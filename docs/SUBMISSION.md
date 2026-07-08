# Submission Package

Everything needed to submit this assignment to **varun@groweasy.ai** by the
**12 July 2026** deadline.

---

## 1. Email (copy-paste, fill the two URLs)

> **To:** varun@groweasy.ai
> **Subject:** Software Developer Assignment — AI CSV Importer — <Your Name>
>
> Hi Varun,
>
> Please find my submission for the AI-powered CSV Importer assignment.
>
> - **Hosted application:** https://<your-app>.vercel.app
> - **GitHub repository:** https://github.com/soulrahulrk/ai-csv-importer
> - **Position applied for:** Software Developer Intern *(or Full-Time — pick one)*
>
> A few things I'd highlight:
>
> - The AI extraction is provider-agnostic (OpenAI / Gemini / Claude) behind a
>   single interface — switchable with one env var — plus a zero-key mock
>   provider so the whole app can be tried without any API costs.
> - The extraction prompt is versioned (v1 → v3) with the reasoning documented
>   in `docs/prompts/`.
> - Batch processing includes bounded concurrency, retries with backoff, and
>   partial-failure handling; progress streams live to the UI over SSE.
> - 58 tests, Docker, and a requirement-by-requirement audit in `docs/AUDIT.md`.
>
> The README has setup instructions and screenshots. Sample CSVs (Facebook /
> real-estate CRM / messy manual sheet) are in `samples/` — the deployed app
> works with them out of the box.
>
> Thank you for reviewing — happy to walk through any part of it.
>
> Best regards,
> <Your Name>
> <phone / LinkedIn optional>

---

## 2. GitHub repository description (the "About" field)

> AI-powered CSV importer that maps any lead export (Facebook, Google Ads, CRM, manual sheets) into a fixed CRM schema. Provider-agnostic LLM extraction (OpenAI/Gemini/Claude), streaming batch processing with retries, Next.js + Express + TypeScript.

## 3. Repository topics

```
csv-importer  ai  llm  openai  gemini  claude  nextjs  typescript
express  crm  data-extraction  tailwindcss  zod  monorepo  react
```

---

## 4. Pre-submission checklist

**Required by the assignment**
- [ ] Application deployed and publicly reachable (Vercel + Railway/Render)
- [ ] Backend `CORS_ORIGIN` set to the deployed frontend URL
- [ ] Frontend `NEXT_PUBLIC_API_URL` set to the deployed backend URL
- [ ] `AI_PROVIDER` set on the backend (+ matching API key) — or left as `mock` for a keyless demo
- [ ] Uploaded a sample CSV on the live site and confirmed results render
- [ ] GitHub repo is **public**
- [ ] README has setup instructions ✅ (already written)
- [ ] Position (Intern / Full-Time) chosen in the email
- [ ] Email sent to varun@groweasy.ai

**Quality gates (all currently green locally)**
- [x] `npm run build` (all workspaces) succeeds
- [x] `npm test` — 58 tests pass
- [x] `npm run lint` — clean (one benign TanStack/React-Compiler info warning)
- [x] `npm run typecheck` — clean, strict, no `any`
- [x] End-to-end verified in a real browser, zero console errors

---

## 5. Screenshots to attach / reference

Already committed in [`docs/screenshots/`](screenshots/) and embedded in the README:

| File | Shows |
|---|---|
| `01-upload-empty-state.png` | Drag & drop upload |
| `02-upload-dark-mode.png` | Dark mode |
| `03-csv-preview.png` | CSV preview with sticky header |
| `04-results-imported.png` | Extracted CRM records + stat cards |
| `05-results-scrolled.png` | Horizontal scroll → confidence / source / note |
| `06-skipped-tab.png` | Skipped rows with reasons |
| `07-results-dark-mode.png` | Results in dark mode |

---

## 6. One-line pitch (for the repo header / portfolio)

> Upload any messy lead CSV; an LLM maps it into your CRM schema — no fixed
> columns, no manual mapping.
