<div align="center">

# AI CSV Importer — GrowEasy CRM

**Upload any lead export — Facebook, Google Ads, a CRM dump, or a hand-typed sheet — and let an LLM map it into the GrowEasy CRM schema. No fixed column names. No manual mapping.**

![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6)
![Next.js](https://img.shields.io/badge/Next.js-16-black)
![Express](https://img.shields.io/badge/Express-4-000000)
![Tests](https://img.shields.io/badge/tests-58%20passing-brightgreen)
![AI Providers](https://img.shields.io/badge/AI-OpenAI%20%7C%20Gemini%20%7C%20Claude%20%7C%20Mock-8b5cf6)

</div>

**[Open the live app · Clean a lead file](https://rahul-live-tools.vercel.app/csv/)**

Upload CSV, correct suggested columns, deduplicate contacts and download accepted and skipped rows. The hosted path uses rules and does not call an LLM or write to a CRM. [Standalone Python backend](live_backend/) · [API contract](https://github.com/soulrahulrk/rahul-live-tools/blob/main/API.md) · [Tests](https://github.com/soulrahulrk/rahul-live-tools/tree/main/tests)

> **The challenge isn't parsing CSVs — it's mapping arbitrary, messy layouts into a fixed CRM schema.** This app does that with a provider-agnostic AI extraction layer, streaming batch processing with retries and partial-failure handling, and a polished upload → preview → confirm → results flow.

<div align="center">
  <img src="docs/screenshots/03-csv-preview.png" alt="CSV preview with sticky-header table" width="80%" />
</div>

---

## Highlights

- 🧠 **Semantic AI field mapping** — infers meaning from headers *and* values, so `full_name`, `Contact No.`, `Ph`, `E-mail Address` all map correctly. [Prompt engineering write-up →](docs/prompts/README.md)
- 🔌 **Provider-agnostic AI** — OpenAI, Gemini, Claude, or a built-in **mock** (zero API keys) behind one interface. Switch with a **single env var**, `AI_PROVIDER`.
- 🌊 **Streaming batch engine** — bounded concurrency, exponential-backoff retries, and **partial success**: one failed batch degrades to skipped rows instead of tanking the whole import.
- 📡 **Live progress over SSE** — real-time batch/row/retry counts, with automatic REST fallback if the stream drops.
- 🎨 **Polished SaaS UI** — drag & drop, sticky-header **virtualized** tables (50k rows scroll smoothly), dark mode, confidence indicators, empty/error states, JSON/CSV export.
- 🧱 **Type-safe end to end** — one shared Zod schema drives the AI prompt, the API validation, and the UI table. Strict TS, **no `any`**.
- ✅ **58 tests**, Docker, and one-command local run.

---

## Table of contents

- [Quick start](#quick-start)
- [Screenshots](#screenshots)
- [How it works](#how-it-works)
- [Tech stack](#tech-stack)
- [Project structure](#project-structure)
- [Configuration](#configuration)
- [Switching AI providers](#switching-ai-providers)
- [API reference](#api-reference)
- [Testing](#testing)
- [Deployment](#deployment)
- [Design decisions](#design-decisions)
- [Known limitations & future work](#known-limitations--future-work)

---

## Quick start

**Prerequisites:** Node.js ≥ 20, npm ≥ 9.

```bash
git clone https://github.com/soulrahulrk/ai-csv-importer.git
cd ai-csv-importer
npm install

# Backend env — defaults to the mock provider (no API key needed)
cp apps/api/.env.example apps/api/.env
# Frontend env
cp apps/web/.env.local.example apps/web/.env.local

# Run both dev servers (api :4000, web :3000)
npm run dev
```

Open **http://localhost:3000** and upload one of the [sample CSVs](samples/).

> 💡 **It works out of the box with no API keys.** The default `AI_PROVIDER=mock`
> uses a deterministic heuristic extractor so you can try the entire flow —
> upload, batching, live progress, results, export — without spending on any LLM.
> To use a real model, set `AI_PROVIDER` and the matching key (see
> [Switching AI providers](#switching-ai-providers)).

### Or run everything in Docker

```bash
docker compose up --build          # mock provider, api :4000 + web :3000
# real provider:
AI_PROVIDER=openai OPENAI_API_KEY=sk-... docker compose up --build
```

---

## Screenshots

| Upload (empty state) | CSV preview |
|---|---|
| ![Upload](docs/screenshots/01-upload-empty-state.png) | ![Preview](docs/screenshots/03-csv-preview.png) |

| Extracted results + stats | Skipped rows (with reason) |
|---|---|
| ![Results](docs/screenshots/04-results-imported.png) | ![Skipped](docs/screenshots/06-skipped-tab.png) |

| Results — scrolled (confidence, source, note) | Dark mode |
|---|---|
| ![Scrolled](docs/screenshots/05-results-scrolled.png) | ![Dark](docs/screenshots/07-results-dark-mode.png) |

---

## How it works

```
Upload CSV ─▶ Client-side preview (PapaParse, streamed, no server call)
           ─▶ Confirm ─▶ POST /imports ─▶ stream-parse (fast-csv) ─▶ async job (202)
           ─▶ SSE progress ◀─ batch engine: chunk ─▶ AI provider ─▶ Zod-validate
                                            (concurrency + retry + partial success)
           ─▶ Results: imported + skipped tables, stats, JSON/CSV export
```

1. **Upload & preview** — the CSV is parsed *in the browser* for an instant
   preview. No AI, no backend call yet — exactly as the assignment specifies.
2. **Confirm** — only now does the file POST to the backend, which stream-parses
   it and returns a `jobId` immediately (`202 Accepted`).
3. **Extract** — rows are chunked into batches and sent to the configured AI
   provider concurrently, each validated against the shared Zod schema. Progress
   streams back live over SSE.
4. **Results** — imported records and skipped rows (with reasons) are shown in
   separate virtualized tables, with per-row confidence and one-click export.

Full write-up: **[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)**.

### The AI mapping

The extraction prompt went through three iterations (naive → semantic →
few-shot). The final version maps on **semantic meaning** rather than header
names, normalizes dates/phones/emails, handles multiple emails/phones per row,
skips contact-less rows, emits a confidence score, and returns **strict JSON**
reconciled per source row. The full versioned history and rationale:
**[docs/prompts/](docs/prompts/README.md)**.

---

## Tech stack

**Frontend** — Next.js 16 (App Router) · TypeScript · Tailwind CSS v4 ·
shadcn/ui · TanStack Table + Virtual · PapaParse · next-themes · Lucide · Sonner

**Backend** — Node.js · Express · TypeScript · fast-csv · Zod · Pino · Multer ·
Helmet · express-rate-limit

**AI** — provider abstraction over `openai`, `@google/genai`,
`@anthropic-ai/sdk`, plus a dependency-free mock

**Tooling** — npm workspaces monorepo · Vitest · ESLint · Prettier · Docker

---

## Project structure

```
csv-importer-ai/
├── apps/
│   ├── api/          Express + TS backend (controllers, services, middlewares, tests)
│   └── web/          Next.js frontend (App Router, components, hooks, lib)
├── packages/
│   └── shared/       CRM types, Zod schemas, constants — single source of truth
├── docs/             architecture, prompt versions, screenshots, audit
├── samples/          example CSVs (Facebook / real-estate CRM / messy manual)
└── docker-compose.yml
```

A [detailed folder map is in the architecture doc](docs/ARCHITECTURE.md#folder-structure).

---

## Configuration

Backend — [`apps/api/.env.example`](apps/api/.env.example):

| Variable | Default | Description |
|---|---|---|
| `PORT` | `4000` | API port |
| `CORS_ORIGIN` | `http://localhost:3000` | Allowed frontend origin(s), comma-separated |
| `AI_PROVIDER` | `mock` | **`mock` · `openai` · `gemini` · `claude`** |
| `OPENAI_API_KEY` / `OPENAI_MODEL` | — / `gpt-4o-mini` | OpenAI credentials |
| `GEMINI_API_KEY` / `GEMINI_MODEL` | — / `gemini-2.0-flash` | Gemini credentials |
| `CLAUDE_API_KEY` / `CLAUDE_MODEL` | — / `claude-sonnet-5` | Claude credentials |
| `BATCH_SIZE` | `25` | Rows per AI batch |
| `BATCH_CONCURRENCY` | `4` | Max concurrent AI batches |
| `MAX_RETRIES` | `3` | Retries per failed batch |
| `MAX_UPLOAD_SIZE_MB` | `15` | Upload size limit |

Frontend — [`apps/web/.env.local.example`](apps/web/.env.local.example):

| Variable | Default | Description |
|---|---|---|
| `NEXT_PUBLIC_API_URL` | `http://localhost:4000` | Backend base URL |

---

## Switching AI providers

The whole point of the abstraction: change **one variable**, restart, done.

```bash
# apps/api/.env
AI_PROVIDER=openai
OPENAI_API_KEY=sk-...
```

```bash
AI_PROVIDER=gemini
GEMINI_API_KEY=...
```

```bash
AI_PROVIDER=claude
CLAUDE_API_KEY=...
```

No code changes anywhere — every route, service, and test depends on the
`AiProvider` interface, never on a vendor. Adding a new provider is one adapter
file + one line in the factory. See
[`apps/api/src/services/ai/`](apps/api/src/services/ai/).

---

## API reference

Base URL: `/api/v1`

### `POST /imports`
Upload a CSV (multipart, field `file`). Parses and creates an async extraction job.

```bash
curl -F "file=@samples/facebook-lead-ads.csv" http://localhost:4000/api/v1/imports
```
```jsonc
// 202 Accepted
{ "jobId": "…", "fileName": "facebook-lead-ads.csv", "totalRows": 5,
  "totalBatches": 1, "headers": ["created_time","full_name", …], "status": "queued" }
```

### `GET /imports/:jobId`
Current job state (poll / REST fallback). Returns the full result once `completed`:
```jsonc
{ "status": "completed", "importedCount": 4, "skippedCount": 1, "durationMs": 168,
  "records": [ { "name": "Aditi Rao", "email": "…", "country_code": "+91",
                 "mobile_without_country_code": "9822011223", "crm_note": "Other emails: …",
                 "data_source": "sarjapur_plots", "confidence": 0.85, "rowNumber": 1 } ],
  "skipped": [ { "rowNumber": 2, "reason": "No email or mobile number present", "raw": {…} } ] }
```

### `GET /imports/:jobId/stream`
Server-Sent Events stream of live progress (`event: update`) until terminal.

### `GET /health` · `GET /ready`
Liveness (+ active provider) and readiness.

Errors follow a consistent shape: `{ "error": { "code", "message", "details?" } }`.

---

## Testing

```bash
npm test                       # all workspaces
npm test --workspace apps/api  # backend: CSV edge cases, mock provider, batch retry, API
npm test --workspace apps/web  # frontend: formatters, crm-display, export, hooks
```

**58 tests.** Backend covers malformed/blank/huge CSVs, duplicate & blank
headers, BOM, embedded newlines, the skip rule, multi-email/phone handling,
batch retry + non-retryable + partial-failure behavior, prompt integrity, and a
full end-to-end API flow (supertest). Frontend covers formatters, CRM display
mapping, CSV/JSON export escaping, and the preview hook's validation.

---

## Deployment

- **Frontend → Vercel.** Import the repo, set root to `apps/web`, add
  `NEXT_PUBLIC_API_URL`. Config in [`apps/web/vercel.json`](apps/web/vercel.json).
- **Backend → Railway / Render.** Deploy [`apps/api/Dockerfile`](apps/api/Dockerfile);
  healthcheck `/api/v1/health`. Blueprints: [`railway.json`](railway.json),
  [`render.yaml`](render.yaml). Set `AI_PROVIDER`, the API key, and `CORS_ORIGIN`.
- **Anywhere → Docker.** `docker compose up --build` runs both.

Full guide: **[docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)**.

---

## Design decisions

- **Shared schema package** — the CRM contract lives in one place; the prompt,
  validation, and UI can't drift apart.
- **Mock provider as default** — reviewers (and CI) run the whole product with
  zero keys and zero spend; real inference is one env var away.
- **Partial success over all-or-nothing** — a flaky AI batch shouldn't discard
  hundreds of already-extracted rows; failed batches become skipped rows.
- **`sourceIndex` accounting** — every input row is reconciled to exactly one
  output (imported or skipped), so the Total Imported / Total Skipped counts are
  provable, not guessed.
- **Stateless by default** — jobs live in a TTL'd in-memory store; swapping in
  Redis/Postgres touches one file.
- **React Compiler-clean** — hydration guard uses `useSyncExternalStore`, no
  setState-in-effect; strict lint passes.

---

## Known limitations & future work

- **In-memory jobs** — results are lost on server restart and don't share across
  instances. Next: pluggable Redis/Postgres job store (already isolated to one file).
- **No auth** — endpoints are rate-limited but open. Next: API keys / session auth.
- **Preview caps at 100 rows** — full file is still counted and fully processed;
  only the on-screen preview is capped (deliberately, for browser performance).
- **Mock provider is heuristic** — great for demos/tests and covers the common
  cases, but real semantic nuance needs a real LLM (`AI_PROVIDER=openai|gemini|claude`).
- **Future:** editable mapping before confirm, import history, per-field
  confidence, and a prompt-eval harness scoring providers against fixtures.

---

<div align="center">

Built for the GrowEasy Software Developer assignment.
See the **[requirement audit](docs/AUDIT.md)** for a requirement-by-requirement mapping.

</div>

## Interactive browser demo

[Open CSV lead mapper](https://portfoliork-gamma.vercel.app/demos/ai-csv-importer.html)

Paste a small CSV sample to normalize contact fields and detect duplicates. This local parser demonstrates the mock provider workflow. No CRM writes or external AI calls.

Open [the standalone HTML file](browser-demo/index.html) locally to try it offline. It runs entirely in the browser without a server, account or API key.
