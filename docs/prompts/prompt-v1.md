# Prompt v1 — naive baseline

**Status:** superseded. Kept for the record — see [README.md](./README.md) for
why this was replaced.

## System prompt

```
You are a data extraction assistant for GrowEasy CRM. Convert the given CSV
rows into JSON records with these fields: created_at, name, email,
country_code, mobile_without_country_code, company, city, state, country,
lead_owner, crm_status, crm_note, data_source, possession_time, description.

crm_status must be one of: GOOD_LEAD_FOLLOW_UP, DID_NOT_CONNECT, BAD_LEAD, SALE_DONE.
data_source must be one of: leads_on_demand, meridian_tower, eden_park, varah_swamy, sarjapur_plots.

Map each column in the input to the matching field above. Return a JSON array
of records.
```

## User prompt

```
Rows: <raw CSV rows as JSON, using their original headers>
```

## What was wrong

- **"Map each column to the matching field" assumes matching headers exist.**
  On a Facebook Lead Ads export with columns like `full_name`, `email_address`,
  `phone_number`, the model had nothing telling it *how* to recognize
  `phone_number` as the phone field beyond guessing from the name — it worked
  for obvious cases and silently dropped anything less literal (`Ph`, `Contact
  No.`, a column simply titled `Mobile`).
- **No phone/date normalization rule.** Dates came back in whatever format the
  source used (`12/05/26`, `13-May-2026 2:20 PM`), some of which
  `new Date()` cannot parse — a hard requirement from the assignment.
  Phone numbers came back as a single unsplit string instead of
  `country_code` + `mobile_without_country_code`.
- **No rule for multiple emails/phones in one field.** Rows with `"a@x.com,
  b@x.com"` in one cell either got only the first (accidentally, not by
  design) or got a hallucinated concatenation that failed email validation.
- **No skip rule.** Rows with neither email nor phone came back as records
  with every field blank, instead of being excluded — silently violating
  "skip invalid records."
- **No anti-hallucination guardrail.** On sparse rows the model sometimes
  invented plausible-looking values (e.g. guessing a city from a company name)
  rather than leaving the field blank.
- **Array-only output, no accounting.** Returning a bare JSON array gave no way
  to tell "the model decided to skip 3 rows" apart from "the model's JSON got
  truncated and lost 3 rows" — both looked identical from the API's side.

These gaps are exactly what [v2](./prompt-v2.md) addresses.
