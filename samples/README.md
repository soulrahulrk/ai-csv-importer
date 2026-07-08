# Sample CSVs

Three deliberately different export shapes to exercise the AI mapping. Upload any
of these on the home page (they all work with the default `mock` provider — no API
key needed).

| File | Simulates | Highlights it exercises |
|---|---|---|
| `facebook-lead-ads.csv` | Facebook Lead Ads export | ISO `created_time`, `p:+91...` phone prefix, two emails in one cell, `campaign_name` → `data_source`, a contact-less row that gets skipped |
| `realestate-crm-export.csv` | Real-estate CRM export | Explicit `Stage` → `crm_status`, `Possession` field, split primary/alt phones, `Project` → `data_source`, a fully blank row |
| `messy-manual-sheet.csv` | Hand-typed spreadsheet | Duplicate `Contact` headers, a blank header column, multiple emails/phones, free-text status keywords, a row with no email or phone |

Each file intentionally includes at least one row that should be **skipped**
(no email and no mobile number) so you can see the imported/skipped split in the
results view.
