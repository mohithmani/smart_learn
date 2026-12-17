# FOCUSLY — Integration Requirements

All external integrations must sit behind clean, replaceable adapter interfaces so credentials, quotas, and providers can be managed without coupling domain logic. **Never hard-code secrets or expose server-side API keys to the client bundle.**

---

## 1. AI & Machine Learning Integrations

| Service                 | Purpose                                                                                            | Implementation & Guardrails                                                                                                                                                                                        |
| ----------------------- | -------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Ollama + Gemma 3 4B** | Local/controlled inference for routine explanations, assessment drafting, tutoring, and vision Q&A | Validate target hardware (GPU/CPU, RAM/VRAM), quantization, context length, and concurrency. Developer laptop is not a global production service; plan dedicated GPU or managed inference for prod.                |
| **Gemini API**          | Cloud model for approved external resource discovery and fallback reasoning                        | Server-side API key in secrets manager; quota controls, per-user budgets, retry/backoff, safety settings, cost monitoring, non-sensitive logging. Never let search output directly alter official mastery records. |

---

## 2. Video & Media Integrations

| Service                          | Purpose                                                   | Implementation & Guardrails                                                                                                                                                            |
| -------------------------------- | --------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **YouTube Data API v3**          | Video search and metadata retrieval                       | Server-side/restricted API key; monitor quota; adhere to YouTube API Services Terms. Store video IDs, channel, duration, title, attribution.                                           |
| **YouTube IFrame Player API**    | Embedded video playback & timestamp tracking              | Embed official player; do not obscure controls/branding. Capture playback state and current timestamp for Q&A. Do not download/re-host videos or assume universal transcript scraping. |
| **S3-Compatible Object Storage** | Private storage for uploads (images, documents, projects) | AWS S3 / Cloudflare R2 / GCP Cloud Storage. Signed upload/download URLs, MIME/size validation, malware scanning, encryption, lifecycle/retention rules.                                |

---

## 3. Live Meetings & Real-Time Communication

| Service                     | Purpose                                        | Implementation & Guardrails                                                                                                                                                                  |
| --------------------------- | ---------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Google Meet REST API**    | Create/manage Meet spaces and return join URIs | Server-side OAuth scopes and consent; verify Workspace account permissions. Store space name, join URI, organizer, schedule, consent state. (Does not embed Meet as a generic React iframe.) |
| **Google Meet Add-ons SDK** | Render Focusly UI inside Google Meet           | Separate deployed web app (side panel / main stage), Cloud project & Marketplace SDK setup, admin/user installation. Treated as a later, separately reviewed integration.                    |
| **LiveKit / WebRTC**        | Native Focusly-branded in-app video rooms      | SFU/TURN infrastructure, short-lived room tokens issued by Express, host controls, waiting room, moderation, screen sharing, explicit recording consent.                                     |
| **Socket.IO**               | Application events, chat, presence             | Authenticated WebSocket/polling connections integrated with Express API.                                                                                                                     |

---

## 4. Infrastructure, Auth & Communications

| Service                        | Purpose                                     | Implementation & Guardrails                                                                       |
| ------------------------------ | ------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| **MongoDB Atlas**              | Operational DB + Atlas Vector Search        | Network allowlists, least-privilege DB users, automated backups, restore drills.                  |
| **Redis**                      | Cache, rate limits, BullMQ backing store    | TLS in staging/production, memory eviction policies configured appropriately for queues vs cache. |
| **Email Provider**             | Verification, password reset, notifications | Resend, SendGrid, or AWS SES (chosen after region & deliverability review).                       |
| **Google Identity Services**   | Optional Google OAuth login                 | Standard OAuth2 flow; keep client secret server-side.                                             |
| **Monitoring & Errors**        | Observability                               | Sentry / OpenTelemetry, structured logs, uptime & AI cost alerts.                                 |
| **Maps / Payments (Optional)** | Local events, paid subscriptions, payouts   | Deferred beyond core MVP; add only when a validated feature requires it.                          |
