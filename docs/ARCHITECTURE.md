# Architecture

A monorepo with three workspaces: a **Next.js** frontend, an **Express +
TypeScript** backend, and a **shared** package that both depend on. The design
goal is that the CRM schema is defined once and every layer — the AI prompt,
the API validation, and the UI table — reads from that single definition.

## High-level flow

```
┌──────────────────────────────┐         ┌───────────────────────────────────────┐
│         Browser (Next.js)    │         │          API (Express + TS)           │
│                              │         │                                       │
│  1. Drag/drop CSV            │         │                                       │
│  2. PapaParse preview ───────┼─ shows ─▶ (no server call yet)                  │
│     (client-side, streamed)  │  table  │                                       │
│                              │         │                                       │
│  3. Confirm ─── POST /imports (multipart) ──▶ multer → CSV stream parse        │
│                              │         │        → create in-memory job (202)   │
│                              │◀── jobId, headers, totalRows ──────────┘        │
│                              │         │                                       │
│  4. SSE  GET /imports/:id/stream ─────▶ batch engine runs in background:       │
│     live progress bar   ◀── update events ── chunk → AI provider → validate    │
│                              │         │        (concurrency + retry + partial)│
│                              │         │                                       │
│  5. terminal 'update' with   │         │   AI Provider (swappable)             │
│     full records + skipped   │         │   mock │ openai │ gemini │ claude     │
│  6. Results tables + export  │         │                                       │
└──────────────────────────────┘         └───────────────────────────────────────┘
```

## Folder structure

```
csv-importer-ai/
├── apps/
│   ├── api/                        # Express + TypeScript backend
│   │   ├── src/
│   │   │   ├── config/env.ts       # Zod-validated environment config (fail-fast)
│   │   │   ├── controllers/        # thin HTTP handlers (health, import)
│   │   │   ├── routes/             # route → controller wiring, versioned /api/v1
│   │   │   ├── middlewares/        # error handler, upload (multer), rate limit, logging
│   │   │   ├── services/
│   │   │   │   ├── csv/            # streaming CSV parser (fast-csv)
│   │   │   │   ├── ai/            # provider abstraction, adapters, prompt, JSON extractor
│   │   │   │   └── import/        # job orchestration, batch processor, job store
│   │   │   ├── validation/         # Zod request schemas
│   │   │   ├── utils/              # logger, retry, async-pool, sse, errors, id
│   │   │   ├── app.ts              # Express app assembly
│   │   │   └── server.ts           # bootstrap + graceful shutdown
│   │   └── tests/                  # vitest: csv, mock provider, batch, prompt, api
│   └── web/                        # Next.js (App Router) frontend
│       └── src/
│           ├── app/                # layout, page (the import flow state machine)
│           ├── components/
│           │   ├── importer/       # dropzone, preview, progress, results, tables
│           │   ├── layout/         # header, theme toggle
│           │   ├── providers/      # theme provider
│           │   └── ui/             # shadcn/ui primitives
│           ├── hooks/              # useCsvPreview, useImportJob, useHasMounted
│           └── lib/                # api-client, csv-preview, formatters, export, crm-display
├── packages/
│   └── shared/                     # types, Zod schemas, CRM constants, header normalizer
│       └── src/                    # THE single source of truth for the CRM contract
└── docs/                           # architecture, prompt versions, audit
```

## Why a shared package

The CRM schema (15 fields + the two enum sets) appears in four places: the AI
prompt, the backend response validation, the export utilities, and the frontend
results table. Defining it once in `packages/shared/src/constants.ts` and
deriving everything else from it means adding a field or changing an allowed
`crm_status` value is a one-line change that propagates everywhere, and it's
impossible for the prompt to promise a field the schema doesn't validate.

## API flow

| Method | Route | Purpose |
|---|---|---|
| `GET` | `/api/v1/health` | Liveness + which AI provider is active |
| `GET` | `/api/v1/ready` | Readiness — verifies the configured provider can be constructed |
| `POST` | `/api/v1/imports` | Multipart CSV upload → parse → create async job → `202 { jobId, headers, totalRows, totalBatches }` |
| `GET` | `/api/v1/imports/:jobId` | Poll the current job state (REST fallback for SSE) |
| `GET` | `/api/v1/imports/:jobId/stream` | Server-Sent Events stream of live progress until terminal |

The upload endpoint returns **202 Accepted** immediately after parsing, then
extraction runs in the background — the client subscribes to progress rather
than holding a long request open. This is what makes the progress bar and
partial-result streaming possible.

## Frontend flow (state machine)

The page ([`apps/web/src/app/page.tsx`](../apps/web/src/app/page.tsx)) is a
single state machine driven by two hooks:

- `useCsvPreview` — validates the file (type/size), parses it **entirely
  client-side** with PapaParse's streaming `step` API (only the first 100 rows
  are materialized for preview; the rest are counted, not stored) and exposes
  `idle → parsing → ready | error`.
- `useImportJob` — POSTs the file, opens the SSE stream, and exposes
  `idle → uploading → processing → completed | failed`. If the SSE connection
  degrades it automatically falls back to a one-shot REST poll before giving up.

Render states: **empty** (dropzone) → **preview** (table + confirm bar) →
**processing** (progress card) → **completed** (summary + imported/skipped
tabs + export) or **error** (retry). No AI runs until the user clicks Confirm,
per the assignment.

## AI flow & provider abstraction

Every vendor implements one interface:

```ts
interface AiProvider {
  readonly name: string;
  extractBatch(input: AiBatchInput): Promise<AiBatchOutput>;
}
```

The prompt, the JSON extraction, and the Zod validation are **100% shared**. An
adapter's only job is "take (system, user) text → call the vendor SDK → return
raw text." A single factory reads `AI_PROVIDER` and returns the right instance —
so switching OpenAI ↔ Gemini ↔ Claude ↔ mock is a **one-line env change**,
nothing else in the codebase moves.

- **`mock`** — deterministic, dependency-free heuristic extractor. Ships as the
  default so the entire app (upload → batch → progress → results) runs and is
  testable with **zero API keys and zero network calls**.
- **`openai` / `gemini` / `claude`** — real LLM adapters using the official SDKs
  with JSON-mode + `temperature: 0`.

## CSV flow

Upload is streamed through `fast-csv` (never buffered as one giant string).
Headers are normalized once in the shared package — the **same** normalizer runs
client-side in the preview — so blank, whitespace-only, BOM-prefixed, and
duplicate column names (`email`, `email` → `email`, `email_2`) are handled
identically in preview and on the server. Empty files, header-only files, and
malformed quoting are rejected with specific error codes.

## Batch processing

`runBatchExtraction` chunks rows into fixed-size batches (`BATCH_SIZE`, default
25) and runs them through a bounded concurrency pool (`BATCH_CONCURRENCY`,
default 4). Each batch is retried on transient failures with exponential
backoff + jitter (`MAX_RETRIES`, default 3). Retryable vs non-retryable is
classified from the error (429/5xx/network = retry; 4xx auth = don't).

**Partial success is a first-class outcome:** a batch that still fails after all
retries does not fail the import — its rows are recorded as *skipped* with the
failure reason, so one bad batch degrades gracefully instead of discarding
everything already extracted. Progress (`completedBatches`, `importedCount`,
`skippedCount`, `retryCount`) is emitted after every batch and pushed to the
client over SSE.

## Error handling

- **Config**: env is Zod-validated at boot; invalid config fails fast with a
  readable message instead of a runtime surprise.
- **HTTP**: a central error middleware maps `AppError`, `ZodError`, and multer
  errors to `{ error: { code, message, details } }` with correct status codes;
  4xx are logged as warnings, 5xx with full stack.
- **AI**: every adapter wraps SDK errors in a typed `AiProviderError` carrying a
  `retryable` flag; malformed/fenced model output is defensively unwrapped and
  Zod-validated before it's trusted.
- **Client**: typed `ApiClientError`, per-state error UI with retry, SSE
  auto-fallback to REST.

## Retry mechanism

Two independent layers:
1. **Per-batch** (backend): exponential backoff + full jitter, bounded by
   `MAX_RETRIES`, skipping non-retryable errors (`utils/retry.ts`).
2. **Per-stream** (frontend): if the SSE connection drops repeatedly, the client
   closes it and reconciles via a REST `GET` before surfacing an error, so a
   flaky proxy doesn't strand the user on a half-finished progress bar.

## State / persistence

Stateless by design (the assignment permits it). Jobs live in an in-memory store
with a TTL so a long-running server doesn't leak. Swapping the store for Redis
or Postgres is isolated to `import-job.store.ts` — no other file assumes memory.

## Deployment

- **Frontend** → Vercel (Next.js `standalone` output; `NEXT_PUBLIC_API_URL`
  points at the backend).
- **Backend** → Railway / Render / any Docker host (multi-stage `Dockerfile`,
  `/api/v1/health` healthcheck).
- **Local** → `docker compose up` runs both together; or `npm run dev` runs both
  dev servers.

## Environment variables

See [`apps/api/.env.example`](../apps/api/.env.example) and
[`apps/web/.env.local.example`](../apps/web/.env.local.example). The one that
matters most: **`AI_PROVIDER`** (`mock` | `openai` | `gemini` | `claude`) — the
single switch that changes the AI backend.
