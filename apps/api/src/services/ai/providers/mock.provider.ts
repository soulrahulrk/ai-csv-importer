import type { AiExtractedRecord, AiExtractionResponse } from '@csv-importer/shared';
import { CRM_STATUS_VALUES, DATA_SOURCE_VALUES } from '@csv-importer/shared';
import { PROMPT_VERSION } from '../prompt.js';
import type { AiBatchInput, AiBatchOutput, AiProvider } from '../types.js';

const EMAIL_RE = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/gi;
const PHONE_RE = /(\+?\d[\d\s().-]{7,}\d)/g;

const HEADER_HINTS: Record<string, RegExp> = {
  // Note: these intentionally match word-adjacent and plural forms too
  // (e.g. "Comments", "Notes", "email_address") — real headers are rarely the
  // exact singular keyword, so we anchor on the start of a word only.
  name: /\b(name|lead|contact|customer)/i,
  company: /\b(compan|organi[sz]ation|business|firm)/i,
  city: /\bcit(y|ies)\b/i,
  state: /\b(state|province|region)/i,
  country: /\bcountr(y|ies)\b/i,
  lead_owner: /\b(owner|agent|assigned|\brep\b|sales[_ ]?rep)/i,
  crm_status: /\b(status|stage|outcome|disposition)/i,
  data_source: /\b(source|campaign|project|utm)/i,
  possession_time: /\bpossession/i,
  description: /\b(desc|requirement|interest)/i,
  crm_note: /\b(note|remark|comment|feedback)/i,
  created_at: /\b(date|created|timestamp|\btime\b)/i,
};

// Ordered by priority — the first pattern that matches wins, so more specific
// "closed won" / "closed lost" phrasings resolve before generic keywords.
const STATUS_KEYWORD_MAP: Array<[RegExp, (typeof CRM_STATUS_VALUES)[number]]> = [
  [/sale|closed[ -]?won|converted|\bwon\b|deal[ -]?(done|closed)|onboard/i, 'SALE_DONE'],
  [/not[ -]?interested|closed[ -]?lost|junk|invalid|\bbad\b|spam/i, 'BAD_LEAD'],
  [/no[ -]?(answer|response|connect|pick)|unreachable|busy|not[ -]?reachable/i, 'DID_NOT_CONNECT'],
  [/follow|interested|\bgood\b|\bhot\b|\bwarm\b|qualified/i, 'GOOD_LEAD_FOLLOW_UP'],
];

const DATE_LIKE_RE = /^\d{4}-\d{2}-\d{2}([ T]\d{2}:\d{2}(:\d{2})?)?$|^\d{1,2}[/-]\d{1,2}[/-]\d{2,4}$/;

function isLikelyDate(value: string): boolean {
  return DATE_LIKE_RE.test(value.trim());
}

function normalizePhone(raw: string): { countryCode: string; number: string } {
  const digits = raw.replace(/[^\d+]/g, '');
  if (digits.startsWith('+')) {
    const withoutPlus = digits.slice(1);
    if (withoutPlus.length > 10) {
      return { countryCode: `+${withoutPlus.slice(0, withoutPlus.length - 10)}`, number: withoutPlus.slice(-10) };
    }
    return { countryCode: '+91', number: withoutPlus };
  }
  if (digits.length === 10) return { countryCode: '+91', number: digits };
  if (digits.length > 10) return { countryCode: `+${digits.slice(0, digits.length - 10)}`, number: digits.slice(-10) };
  return { countryCode: '', number: digits };
}

function matchEnum(value: string, allowed: readonly string[]): string {
  const normalized = value.trim().toUpperCase().replace(/[\s-]+/g, '_');
  return allowed.includes(normalized) ? normalized : '';
}

/**
 * Fuzzy-matches a free-text source/campaign/project value (e.g. "Sarjapur Plots
 * - June", "Meridian Tower - Phase 2") to an allowed `data_source` slug by
 * checking whether the text contains the slug's distinctive lead token
 * (sarjapur, meridian, eden, varah). Exact match still wins first. Mirrors what
 * the prompt asks real LLMs to do for the data_source field.
 */
function matchDataSource(value: string): string {
  const exact = matchEnum(value, DATA_SOURCE_VALUES);
  if (exact) return exact;

  const haystack = value.toLowerCase();
  for (const slug of DATA_SOURCE_VALUES) {
    const leadToken = slug.split('_')[0] ?? '';
    if (leadToken.length >= 4 && haystack.includes(leadToken)) return slug;
  }
  if (/on[ -]?demand/.test(haystack)) return 'leads_on_demand';
  return '';
}

/**
 * Deterministic, dependency-free heuristic extractor. It ships as `AI_PROVIDER=mock`
 * so the whole product — upload, batching, progress, results UI — can be
 * demoed and tested with zero API keys and zero network calls. Real semantic
 * inference (the actual assignment challenge) is delegated to the OpenAI /
 * Gemini / Claude adapters, which share the exact same prompt.
 */
export class MockAiProvider implements AiProvider {
  readonly name = 'mock';

  async extractBatch(input: AiBatchInput): Promise<AiBatchOutput> {
    const start = performance.now();
    const records: AiExtractedRecord[] = [];
    const skipped: AiExtractionResponse['skipped'] = [];

    input.rows.forEach((row, sourceIndex) => {
      const entries = Object.entries(row);
      const emails = new Set<string>();
      const phones = new Set<string>();
      const byField: Record<string, string> = {};

      for (const [key, rawValue] of entries) {
        const value = (rawValue ?? '').toString().trim();
        if (!value) continue;

        for (const match of value.matchAll(EMAIL_RE)) emails.add(match[0]);

        // Skip phone-scanning fields that are clearly dates/timestamps (e.g. "2026-05-13
        // 14:20:48") — their digit runs are long enough to otherwise look phone-shaped.
        if (!HEADER_HINTS.created_at?.test(key) && !isLikelyDate(value)) {
          for (const match of value.matchAll(PHONE_RE)) {
            const { number } = normalizePhone(match[0]);
            if (number.length >= 9 && number.length <= 13) phones.add(match[0].trim());
          }
        }

        for (const [field, hint] of Object.entries(HEADER_HINTS)) {
          if (hint.test(key) && !byField[field]) byField[field] = value;
        }
      }

      const emailList = [...emails];
      const phoneList = [...phones];

      if (emailList.length === 0 && phoneList.length === 0) {
        skipped.push({ sourceIndex, reason: 'No email or mobile number present' });
        return;
      }

      const primaryPhone = phoneList[0] ? normalizePhone(phoneList[0]) : { countryCode: '', number: '' };
      const noteParts: string[] = [];
      if (emailList.length > 1) noteParts.push(`Other emails: ${emailList.slice(1).join(', ')}`);
      if (phoneList.length > 1) noteParts.push(`Other numbers: ${phoneList.slice(1).join(', ')}`);
      if (byField.crm_note) noteParts.push(byField.crm_note);

      // Prefer an explicit status column; otherwise infer from free-text
      // status/notes (mirrors what the prompt asks real LLMs to do — e.g.
      // "Not interested, closed lost" -> BAD_LEAD).
      const statusSource = byField.crm_status ?? '';
      let crm_status = matchEnum(statusSource, CRM_STATUS_VALUES);
      if (!crm_status) {
        const freeText = [statusSource, byField.crm_note, byField.description].filter(Boolean).join(' ');
        const hit = STATUS_KEYWORD_MAP.find(([re]) => re.test(freeText));
        crm_status = hit ? hit[1] : '';
      }

      const data_source = matchDataSource(byField.data_source ?? '');

      const matchedFieldCount = Object.keys(byField).length;
      const confidence = Math.min(0.95, 0.45 + matchedFieldCount * 0.07 + (emailList.length ? 0.1 : 0));

      records.push({
        sourceIndex,
        created_at: byField.created_at ?? '',
        name: byField.name ?? '',
        email: emailList[0] ?? '',
        country_code: primaryPhone.countryCode,
        mobile_without_country_code: primaryPhone.number,
        company: byField.company ?? '',
        city: byField.city ?? '',
        state: byField.state ?? '',
        country: byField.country ?? '',
        lead_owner: byField.lead_owner ?? '',
        crm_status: crm_status as AiExtractedRecord['crm_status'],
        crm_note: noteParts.join(' | '),
        data_source: data_source as AiExtractedRecord['data_source'],
        possession_time: byField.possession_time ?? '',
        description: byField.description ?? '',
        confidence: Number(confidence.toFixed(2)),
      });
    });

    // Simulate realistic network latency so the progress UI has something to show.
    await new Promise((resolve) => setTimeout(resolve, 120 + Math.random() * 180));

    return {
      response: { records, skipped },
      rawText: '<mock-provider: no raw LLM output>',
      latencyMs: performance.now() - start,
      model: 'mock-heuristic-v1',
      promptVersion: PROMPT_VERSION,
    };
  }
}
