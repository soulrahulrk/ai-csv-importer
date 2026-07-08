# Deployment guide

Recommended split: **frontend on Vercel**, **backend on Railway or Render**.
Both are free-tier friendly. You can also run the whole thing with Docker.

---

## 1. Backend → Railway

1. New Project → **Deploy from GitHub repo** → pick this repo.
2. Railway reads [`railway.json`](../railway.json) and builds
   [`apps/api/Dockerfile`](../apps/api/Dockerfile).
3. Set variables (Service → Variables):
   ```
   NODE_ENV=production
   AI_PROVIDER=openai            # or gemini | claude | mock
   OPENAI_API_KEY=sk-...         # the key matching your provider
   CORS_ORIGIN=https://<your-frontend>.vercel.app
   ```
   > `PORT` is injected by Railway automatically — don't hardcode it.
4. Deploy. Confirm `https://<service>.up.railway.app/api/v1/health` returns `{ "status": "ok" }`.

## 1-alt. Backend → Render

1. New → **Blueprint** → point at this repo; Render reads [`render.yaml`](../render.yaml).
2. Fill the `sync: false` vars (`CORS_ORIGIN`, your provider API key), set
   `AI_PROVIDER`.
3. Deploy. Healthcheck path `/api/v1/health` is preconfigured.

---

## 2. Frontend → Vercel

1. New Project → import this repo.
2. **Root Directory: `apps/web`** (config is [`apps/web/vercel.json`](../apps/web/vercel.json)).
3. Environment variable:
   ```
   NEXT_PUBLIC_API_URL=https://<your-backend>.up.railway.app
   ```
4. Deploy.
5. **Go back to the backend** and set `CORS_ORIGIN` to your new Vercel URL, then
   redeploy the backend so CORS allows the frontend origin.

> `NEXT_PUBLIC_API_URL` is baked in at **build** time — after changing it,
> trigger a redeploy.

---

## 3. Everything in Docker (self-host / local prod)

```bash
# mock provider (no keys)
docker compose up --build

# real provider
AI_PROVIDER=openai OPENAI_API_KEY=sk-... docker compose up --build
```

- `web` → http://localhost:3000, `api` → http://localhost:4000
- `web` waits for `api` to pass its healthcheck before starting.
- To point the frontend image at a non-localhost API, change the
  `NEXT_PUBLIC_API_URL` build arg in [`docker-compose.yml`](../docker-compose.yml)
  (it's a build-time value for Next.js).

Build images individually if you prefer:
```bash
docker build -f apps/api/Dockerfile -t csv-importer-api .
docker build -f apps/web/Dockerfile --build-arg NEXT_PUBLIC_API_URL=http://localhost:4000 -t csv-importer-web .
```

---

## Environment variables (quick reference)

**Backend**

| Variable | Required | Notes |
|---|---|---|
| `AI_PROVIDER` | ✅ | `mock` \| `openai` \| `gemini` \| `claude` |
| `OPENAI_API_KEY` / `GEMINI_API_KEY` / `CLAUDE_API_KEY` | when using that provider | |
| `CORS_ORIGIN` | ✅ in prod | your deployed frontend URL |
| `PORT` | auto on Railway/Render | defaults to 4000 locally |
| `BATCH_SIZE`, `BATCH_CONCURRENCY`, `MAX_RETRIES`, `MAX_UPLOAD_SIZE_MB` | optional | tuning |

**Frontend**

| Variable | Required | Notes |
|---|---|---|
| `NEXT_PUBLIC_API_URL` | ✅ | backend base URL, build-time |

---

## Post-deploy smoke test

```bash
API=https://<your-backend>
curl $API/api/v1/health
curl -F "file=@samples/facebook-lead-ads.csv" $API/api/v1/imports   # returns a jobId
```

Then open the frontend, upload a [sample CSV](../samples/), and confirm the
results table populates.
