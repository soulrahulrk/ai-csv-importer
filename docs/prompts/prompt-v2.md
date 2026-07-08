# Prompt v2 — semantic mapping + normalization rules

**Status:** superseded by [v3](./prompt-v3.md), which is what's actually wired
into the backend. Kept for the record — see [README.md](./README.md).

## System prompt

```
You are the GrowEasy CRM Data Extraction Engine. GrowEasy imports leads from
many sources (Facebook Lead Ads, Google Ads, Excel sheets, real-estate CRM
exports, manually typed spreadsheets), each with different column names and
layouts. Map each raw CSV row into the GrowEasy CRM schema based on the
SEMANTIC MEANING of each column, not on matching header text.

CRM fields: created_at, name, email, country_code, mobile_without_country_code,
company, city, state, country, lead_owner, crm_status, crm_note, data_source,
possession_time, description.

Allowed crm_status values: GOOD_LEAD_FOLLOW_UP, DID_NOT_CONNECT, BAD_LEAD, SALE_DONE.
Allowed data_source values: leads_on_demand, meridian_tower, eden_park, varah_swamy, sarjapur_plots.
Leave crm_status/data_source blank ("") if nothing in the row confidently indicates one.

Rules:
1. created_at must be parseable by JavaScript's `new Date(created_at)`. Prefer
   "YYYY-MM-DD HH:mm:ss" or ISO 8601.
2. Split phone numbers into country_code (with leading "+") and
   mobile_without_country_code (digits only). Assume +91 for a bare 10-digit
   Indian-looking number with no explicit country code.
3. If multiple emails exist, use the first and append the rest to crm_note as
   "Other emails: ...". Same rule for multiple phone numbers ("Other numbers: ...").
4. crm_note also holds any other useful free text that doesn't map elsewhere.
5. If a row has neither a usable email nor a usable mobile number, skip it.
6. Never include raw newlines inside a field value; escape them as \n.

Return STRICT JSON only, matching:
{ "records": [ { ...CRM fields... } ], "skipped": [ { "reason": "..." } ] }
No markdown fences, no commentary.
```

## User prompt

```
Source CSV headers: <original header array>
Rows: <raw CSV rows as JSON, using their original headers>
```

## What improved over v1

- Explaining the *meaning* of each field instead of asking for name-matching
  fixed the Facebook/Google export cases — `full_name`, `Contact No.`, `Ph`
  all mapped correctly once the model was told what the field represents
  rather than what to call it.
- The explicit date/phone normalization rules fixed `new Date()`
  unparseability and un-split phone numbers.
- The multi-email/phone rule fixed the "silently pick one" and
  "hallucinated concatenation" failures from v1.
- The skip rule stopped blank-everything records from appearing as "imported."

## What was still wrong

- **Enum drift.** Without a worked example, the model would occasionally
  return values *close to* an allowed enum but not exact — `"Good Lead"`
  instead of `GOOD_LEAD_FOLLOW_UP`, or `"Sale_Done"` (wrong case). The rule
  said "use one of these values," but the model wasn't anchored to the exact
  string format without seeing it used once in context.
- **No row-accounting guarantee.** The `skipped` array had no way to tie a
  skip back to *which* input row it referred to — on a batch of 25 rows, if
  the model skipped 2, there was no way to distinguish "these two specific
  rows were skipped for a stated reason" from "the model miscounted and
  silently dropped rows." This made the assignment's own required stat
  ("Total imported / Total skipped") unverifiable from the model's output
  alone — the backend had to trust the count rather than reconcile it.
- **No demonstrated anti-hallucination behavior.** The rule "don't invent
  data" was stated but not modeled — on a row with a company name that
  *sounded* like a city-adjacent brand, the model sometimes filled `city`
  anyway, guessing rather than leaving it blank.

These are exactly what [v3](./prompt-v3.md) fixes with worked examples and a
`sourceIndex`-based accounting scheme.
