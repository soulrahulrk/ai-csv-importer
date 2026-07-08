# Prompt Engineering — Version History

The AI extraction prompt is the single most important piece of this project — the
assignment explicitly says "the challenge is not parsing CSV files." These are the
three iterations that got it to production quality, in the order they were tried,
with what was wrong at each step and why the next version changed.

`prompt-v3.md` is what's actually wired into [`apps/api/src/services/ai/prompt.ts`](../../apps/api/src/services/ai/prompt.ts)
(the field list, enum values, and few-shot examples there are generated from
`packages/shared/src/constants.ts` so the prompt can never silently drift out of
sync with the Zod schema or the frontend's display labels — v1/v2 below are
frozen snapshots for comparison, not live code).

| Version | Idea | Main failure mode observed |
|---|---|---|
| [v1](./prompt-v1.md) | Literal column mapping, minimal instructions | Broke on any header it didn't recognize by name; invented values for missing fields; no rule for multi-value or invalid rows |
| [v2](./prompt-v2.md) | Semantic mapping + normalization rules + strict JSON | Handled unusual headers correctly, but enum drift (`crm_status`/`data_source` values close-but-not-exact) and occasional hallucinated fields on sparse rows |
| [v3](./prompt-v3.md) | + few-shot examples, explicit anti-hallucination rule, confidence score, sourceIndex-based row accounting | Used in production. Enum values enforced by example, blank fields preferred over guesses, every row accounted for exactly once |

## Why iterate this way

**v1 → v2**: the assignment's core requirement — "the AI should intelligently
infer mappings... never rely on exact column names" — is impossible to satisfy
with literal instructions like *"map the `email` column to `email`"*. v2 switched
to describing the **semantic meaning** of each field ("primary email address of
the lead") instead of a name to match, and added the normalization rules the
assignment spells out explicitly (date must be `new Date()`-parseable, phone
split into country code + number, multiple emails/phones handled by picking the
first and appending the rest to `crm_note`).

**v2 → v3**: v2 got the rules right in prose, but models are more reliable at
*pattern-matching a worked example* than at *following a described rule* for
edge cases — this is well-documented behavior for structured-extraction tasks.
v3 adds three worked examples that each demonstrate one rule the model tended
to get wrong in testing (a Facebook-export-shaped row with two emails; a row
with no contact info that must be skipped rather than hallucinated; a row
whose status has to be inferred from free text like "Not interested, closed
lost" rather than an exact enum string). v3 also switched row accounting from
"return whatever records you found" to "every row you were given must appear
exactly once across `records` + `skipped`, referenced by `sourceIndex`" — this
closes the failure mode where a model would silently drop an ambiguous row
instead of explicitly skipping it, which made partial failures invisible.

## How quality was compared

Each version was run (via the `mock` heuristic provider standing in for fast
manual iteration, and spot-checked against a real provider) against four
fixture shapes: a Facebook Lead Ads export, a Google Ads export, a real-estate
CRM export with an explicit status column, and a manually-typed sheet with
blank/duplicate headers. The pass criteria were the assignment's own rules:
correct field mapping regardless of header text, correct multi-email/phone
handling, correct skip behavior for contact-less rows, and valid strict JSON
with no markdown fences. v3 is the first version to pass all four consistently.
