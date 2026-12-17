# FOCUSLY — Deployment, Security & Rollback Runbook

**Stage:** Step 19 — Security, Testing and Deployment

---

## 1. Security Baseline Checklist

- **HTTPS / TLS:** Terminate TLS 1.2+ at the cloud load balancer/reverse proxy; `upgradeInsecureRequests` enabled in API CSP when `NODE_ENV=production`.
- **Secrets Manager:** Store `JWT_ACCESS_SECRET`, `REFRESH_TOKEN_SECRET`, `MONGODB_URI`, `REDIS_URL`, `GEMINI_API_KEY`, `YOUTUBE_API_KEY`, `GOOGLE_CLIENT_SECRET`, `LIVEKIT_API_SECRET`, `OBJECT_STORAGE_SECRET_KEY`, and `EMAIL_PROVIDER_API_KEY` in a managed secrets vault—never in source control or Vite client bundles.
- **CORS & CSRF:** Configure `WEB_ORIGIN` as an explicit comma-separated allowlist. Cookie-authenticated endpoints (`/api/v1/auth/refresh`, `/api/v1/auth/logout`) enforce `requireCsrfOriginCheck`.
- **Data Governance:** Learners can export (`GET /api/v1/privacy/export`) or delete (`DELETE /api/v1/privacy/account`) their account data. Privileged admin actions are logged in `auditLogs`.

---

## 2. Container Build & Staging Promotion

1. CI runs `lint`, `format:check`, `typecheck`, `build`, `test`, and `npm audit --audit-level=high`.
2. Build container images from repository root:
   - `docker build -f infra/Dockerfile.api -t focusly-api:TAG .`
   - `docker build -f infra/Dockerfile.worker -t focusly-worker:TAG .`
   - `docker build -f infra/Dockerfile.web -t focusly-web:TAG .`
3. Deploy to **Staging** (isolated MongoDB Atlas cluster, Redis, S3 bucket, and OAuth clients).
4. Run smoke checks (`GET /api/v1/health`, auth login/refresh, diagnostic flow) before promoting to **Production**.

---

## 3. Backups & Rollback Procedure

- **Backups:** Enable automated MongoDB Atlas continuous backups/snapshots and perform quarterly restore drills to a staging cluster.
- **Rollback:**
  1. Re-point container orchestrator/service to the previous immutable image tag (`focusly-api:PREV_TAG`, `focusly-web:PREV_TAG`, `focusly-worker:PREV_TAG`).
  2. Verify `GET /api/v1/health` returns `200 OK`.
  3. Inspect Sentry / OpenTelemetry logs and `auditLogs` for root cause before re-promoting.
