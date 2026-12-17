# FOCUSLY — Project Context

> **Live architectural and execution record.** Update this document after every approved development stage. Never remove historical decisions without recording the replacement and its reason.

---

## 1. Project Vision and Objectives

**FOCUSLY** is an AI-powered personalized learning and career development platform designed to help youth worldwide achieve their educational and professional goals. It is a long-term education and career-development platform—not a temporary question-answer chatbot.

**Central Learning Loop:**
`Discover goals -> assess knowledge -> build a roadmap -> learn -> practise -> assess -> update mastery -> discover opportunities -> repeat`

The platform must support both **stream-led learning** (ten initial educational streams mapped to specializations and career opportunities) and **independent/standalone course selection** without forcing a stream.

**Core Product Principles:**

- **Learner-centred:** Adapt to goals, prior knowledge, pace, language, device, and connectivity.
- **Evidence-based:** Recommendations and mastery changes must be tied to observable learning evidence.
- **Globally accessible:** Localization, responsive UI (WCAG 2.2 AA target), low-bandwidth mode, captions, and accessible interactions.
- **Safe AI:** Ground answers in approved sources, expose uncertainty, protect learner data, and keep human review for consequential decisions.
- **Modular:** Model providers and meeting providers are replaceable adapters.

---

## 2. Approved Architecture & Technology Stack

**Architectural Pattern:** Modular monolith for the business API (`apps/api`), plus separately deployable AI gateway/orchestration and background-worker processes (`apps/worker`), with a React SPA frontend (`apps/web`), shared contracts (`packages/shared`), and infrastructure configuration (`infra/`).

| Layer                       | Approved Technologies                                                                                                                                                |
| --------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Frontend**                | React.js, Vite, TypeScript, Tailwind CSS, React Router, TanStack Query, Zustand, Socket.IO client, YouTube IFrame Player API                                         |
| **Backend**                 | Node.js, Express.js, TypeScript, REST API (`/api/v1`), Zod validation, Mongoose, RBAC, rate limiting, OpenAPI specification                                          |
| **Database & Queueing**     | MongoDB Atlas (primary operational DB + Atlas Vector Search for RAG), Redis (cache, sessions/rate limits, BullMQ queues), BullMQ                                     |
| **Artificial Intelligence** | Local Gemma 3 4B via Ollama (core learning, assessment drafting, tutoring), Gemini API (external resource discovery / fallback reasoning), RAG over approved sources |
| **Communication & Media**   | Socket.IO (events/chat/presence), YouTube Data API v3, YouTube IFrame Player API, Google Meet REST API, Google Meet Add-ons SDK, LiveKit / WebRTC                    |
| **Storage & Operations**    | S3-compatible object storage (AWS S3 / Cloudflare R2 / GCP Cloud Storage), Docker, GitHub Actions CI/CD, Secrets Manager, Sentry / OpenTelemetry                     |

---

## 3. Repository Structure (Scaffolded — Step 3)

The workspace (`e:\smart_learning`) is an npm-workspaces monorepo initialized with TypeScript, ESLint, Prettier, Vitest, Docker Compose, and GitHub Actions CI:

```text
focusly/
├── apps/
│   ├── web/        # React + Vite + TypeScript frontend (feature-based modules)
│   ├── api/        # Express.js + TypeScript modular monolith REST & Socket.IO API
│   └── worker/     # BullMQ background workers (ingestion, OCR, embeddings, notifications)
├── packages/
│   └── shared/     # Shared TypeScript types, Zod schemas, constants
└── infra/          # Docker Compose, CI/CD, deployment configs
```

---

## 4. Development Stage Status

- **Current Phase:** Phase B — Sequential Stage Execution
- **Completed Development Stages:**
  - **Step 01 — Project Foundation and Scope** (Completed)
  - **Step 02 — Requirements and User Journeys** (Completed)
  - **Step 03 — System Design and Repository Setup** (Completed)
  - **Step 04 — UX Design System and Navigation** (Completed — Light Theme)
  - **Step 05 — Authentication and Authorization** (Completed)
  - **Step 06 — Learner Profile and Onboarding** (Completed)
  - **Step 07 — Course and Career Catalogue** (Completed)
  - **Step 08 — Baseline Knowledge Assessment** (Completed)
  - **Step 09 — Learner Knowledge Model** (Completed)
  - **Step 10 — Personalized Roadmap Engine** (Completed)
  - **Step 11 — AI Gateway and Local Gemma** (Completed)
  - **Step 12 — Gemini and Retrieval Grounding** (Completed)
  - **Step 13 — AI Lesson Workspace and Whiteboard** (Completed)
  - **Step 14 — YouTube Learning Integration** (Completed)
  - **Step 15 — Image, Document and Voice Support** (Completed)
  - **Step 16 — Assessment, Projects and Adaptive Feedback** (Completed)
  - **Step 17 — Live Classes and Meetings** (Completed)
  - **Step 18 — Career Opportunities and Cognitive Games** (Completed)
  - **Step 19 — Security, Testing and Deployment** (Completed)
  - **Step 20 — Release, Evaluation and Continuous Improvement** (Completed)
- **Current Development Stage:** All 20 stages completed! Closed beta evaluation & continuous improvement tooling ready.

See [DEVELOPMENT_PLAN.md](./DEVELOPMENT_PLAN.md) for the full 20-stage roadmap and dependencies.

---

## 5. Database Schema Overview

Primary database: **MongoDB Atlas** with Mongoose ODM and **Atlas Vector Search** for RAG.
Core collections: `users`, `learnerProfiles`, `streams`, `specializations`, `careerPaths`, `courses`, `modules`, `lessons`, `concepts`, `questionBanks`, `questions`, `assessmentAttempts`, `masteryRecords`, `roadmaps`, `roadmapItems`, `milestones`, `lessonSessions`, `tutorMessages`, `resources`, `videos`, `transcripts`, `meetings`, `meetingParticipants`, `projects`, `submissions`, `opportunities`, `notifications`, `auditLogs`.

See [DATABASE_DESIGN.md](./DATABASE_DESIGN.md) for detailed schemas, indexing, and data governance rules.

---

## 6. API Contracts Overview

REST API mounted under `/api/v1` with Zod request/response validation, RBAC, ownership checks, and rate limiting. Real-time events via Socket.IO.

See [API_SPECIFICATION.md](./API_SPECIFICATION.md) for the full endpoint surface and contracts.

---

## 7. AI Architecture

- **Provider Abstraction:** AI Gateway routes requests to **Ollama (Gemma 3 4B)** or **Gemini API** based on task policy, consent, and availability.
- **Division of Responsibility:**
  - _Gemma 3 4B (Local/Controlled):_ Core tutoring, routine explanations, assessment drafting, image-based question support (vision + OCR where appropriate).
  - _Gemini API (Cloud):_ Approved external resource discovery and fallback reasoning only; never directly alters official learner mastery records.
- **Pipeline:** Authenticate & check consent -> resolve learning context -> retrieve RAG sources -> build versioned prompt -> route to model -> validate structured JSON output -> return with citations/confidence -> log minimal telemetry.
- **Safety:** Defend against prompt injection in retrieved docs; never execute model-generated code; require explicit consent before sending data to external models; provide "not enough evidence" when retrieval is weak.

---

## 8. External Integrations

- **Ollama + Gemma 3 4B** (local/dedicated GPU inference)
- **Gemini API** (cloud discovery/fallback)
- **YouTube Data API v3 & IFrame Player API** (search, metadata, embedded playback, timestamp Q&A; no unauthorized video downloading or universal transcript scraping)
- **Google Meet REST API & Meet Add-ons SDK** (space creation/links via OAuth; separate Add-on for Focusly-inside-Meet)
- **LiveKit / WebRTC** (native Focusly-owned video rooms via SFU/TURN)
- **S3-compatible Object Storage** (signed URLs, MIME/size checks, malware scanning)
- **Transactional Email Provider** (Resend / SendGrid / AWS SES)
- **Maps / Payments** (optional, deferred beyond core MVP)

See [INTEGRATION_REQUIREMENTS.md](./INTEGRATION_REQUIREMENTS.md) for details, constraints, and setup checklists.

---

## 9. Environment Configuration Requirements

Required environment variables (keep secrets out of source control and client bundles):
`NODE_ENV`, `PORT`, `WEB_ORIGIN`, `MONGODB_URI`, `REDIS_URL`, `JWT_ACCESS_SECRET`, `REFRESH_TOKEN_SECRET`, `OLLAMA_BASE_URL`, `OLLAMA_MODEL`, `GEMINI_API_KEY`, `YOUTUBE_API_KEY`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `LIVEKIT_URL`, `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET`, `OBJECT_STORAGE_ENDPOINT`, `OBJECT_STORAGE_BUCKET`, `OBJECT_STORAGE_ACCESS_KEY`, `OBJECT_STORAGE_SECRET_KEY`, `EMAIL_PROVIDER_API_KEY`, `SENTRY_DSN`.

---

## 10. Architectural Decisions Log

| ID    | Decision                                                                | Rationale                                                                                                          | Source                    |
| ----- | ----------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ | ------------------------- |
| AD-01 | Modular monolith (`apps/api`) + separate `apps/worker` & AI gateway     | Easier to develop/operate than premature microservices while preserving clear module boundaries                    | Architecture PDF §4, §22  |
| AD-02 | React + Vite + TS + Tailwind + TanStack Query + Zustand                 | Approved frontend stack with feature-based module organization (`src/features/*`)                                  | Architecture PDF §4, §6   |
| AD-03 | MongoDB Atlas + Vector Search + Redis + BullMQ                          | Operational data, vector RAG, caching, rate limits, and async job processing                                       | Architecture PDF §4, §8   |
| AD-04 | Provider-abstracted AI Gateway (Gemma 3 4B + Gemini API)                | Preserves local-first privacy/cost control with cloud discovery fallback without coupling business logic           | Architecture PDF §10, §22 |
| AD-05 | Hybrid scoring & explainable mastery                                    | Deterministic keys/unit tests/rubrics; LLM is bounded evaluator only, never sole authority for high-stakes grading | Architecture PDF §11      |
| AD-06 | YouTube Data API v3 + IFrame Player API (no forced scraping)            | Embed official player; store IDs; summarize only authorized/creator-provided transcripts                           | Architecture PDF §12, §22 |
| AD-07 | Meeting provider separation (Google Meet API vs LiveKit vs Meet Add-on) | Meet API creates spaces/links; LiveKit powers native UI; Meet Add-on is a separate deployed app                    | Architecture PDF §13, §22 |
| AD-08 | Phased delivery (MVP -> Release 2 -> Release 3)                         | Ship coherent learning loop first before high-cost real-time and multimodal features                               | Architecture PDF §3       |
| AD-09 | Light-theme UI/UX design system (`#f8fafc` canvas, `#ffffff` surfaces)  | User-mandated light theme with WCAG 2.2 AA contrast, low-bandwidth & captions toggles                              | User Directive (Step 04)  |

---

## 11. Testing Results & Known Issues

- **Testing Results:**
  - Step 01: Verified `git init -b main` and presence of `.gitignore`, `.editorconfig`, `README.md`, and `docs/SCOPE_AND_RELEASE_PLAN.md`.
  - Step 02: Documentation stage (no application code yet). Verified `docs/USER_JOURNEYS.md` (5 roles) and `docs/USER_STORIES_AND_ACCEPTANCE_CRITERIA.md` (20 user stories with Given/When/Then criteria).
  - Step 03: `npm run build`, `npm run typecheck`, `npm run lint`, `npm run format:check`, and `npm test` (7/7 tests across `@focusly/shared`, `@focusly/api`, `@focusly/worker`, `@focusly/web`) all passed.
  - Step 04: `npm run lint`, `npm run typecheck`, `npm run build`, `npm run format:check`, and `npm test` (10/10 tests total, including 4 React Testing Library accessibility/navigation tests in `@focusly/web`) all passed.
  - Step 05: `npm run lint`, `npm run typecheck`, `npm run build`, `npm run format:check`, and `npm test` (15/15 tests total across all 4 workspaces, including full auth registration/verification/login/refresh-rotation/RBAC/reset-password integration tests in `@focusly/api`) all passed.
  - Step 06: `npm run lint`, `npm run typecheck`, `npm run build`, `npm run format:check`, and `npm test` (19/19 tests total across all 4 workspaces, including 10-stream catalogue & stream-led/standalone learner profile integration tests) all passed.
  - Step 07: `npm run lint`, `npm run typecheck`, `npm run build`, `npm run format:check`, and `npm test` (24/24 tests total across all 4 workspaces, including course filtering, enrolment, admin RBAC CRUD, and audit logging tests) all passed.
  - Step 08: `npm run lint`, `npm run typecheck`, `npm run build`, `npm run format:check`, and `npm test` (28/28 tests total across all 4 workspaces, including diagnostic generation without answer-key leaks, ownership enforcement, hybrid MCQ + rubric scoring, and instructor/admin question-bank RBAC) all passed.
  - Step 09: `npm run lint`, `npm run typecheck`, `npm run build`, `npm run format:check`, and `npm test` (30/30 tests total across all 4 workspaces, including scored-evidence mastery derivation, explainable recommendation reasons, and reassessment request flow) all passed.
  - Step 10: `npm run lint`, `npm run typecheck`, `npm run build`, `npm run format:check`, and `npm test` (32/32 tests total across all 4 workspaces, including dependency-aware roadmap generation, prerequisite enforcement, ownership checks, and versioned progress preservation) all passed.
  - Step 11: `npm run lint`, `npm run typecheck`, `npm run build`, `npm run format:check`, and `npm test` (36/36 tests total across all 4 workspaces, including AI consent enforcement, prompt-injection/safety moderation, structured JSON schema validation, retry handling, and per-user token budgets) all passed.
  - Step 12: `npm run lint`, `npm run typecheck`, `npm run build`, `npm run format:check`, and `npm test` (40/40 tests total across all 4 workspaces, including PII redaction, approved RAG source retrieval & citations, and opt-in Gemini cloud fallback) all passed.
  - Step 13: `npm run lint`, `npm run typecheck`, `npm run build`, `npm run format:check`, and `npm test` (41/41 tests total across all 4 workspaces, including lesson session lifecycle, ownership enforcement, strict whiteboard JSON schema validation rejecting non-declarative payloads, and SVG whiteboard rendering) all passed.
  - Step 14: `npm run lint`, `npm run typecheck`, `npm run build`, `npm run format:check`, and `npm test` (46/46 tests total across all 4 workspaces, including YouTube search boundary, authorized transcript timestamp Q&A, and metadata/notes fallback) all passed.
  - Step 15: `npm run lint`, `npm run typecheck`, `npm run build`, `npm run format:check`, and `npm test` (50/50 tests total across all 4 workspaces, including signed upload MIME/size validation, malware scan gating, handwriting uncertainty preservation, and microphone consent checks) all passed.
  - Step 16: `npm run lint`, `npm run typecheck`, `npm run build`, `npm run format:check`, and `npm test` (53/53 tests total across all 4 workspaces, including practical/coding submission evaluation, post-evaluation mastery updates, progress summary with spaced-practice due items, and appeal/instructor review RBAC) all passed.
  - Step 17: `npm run lint`, `npm run typecheck`, `npm run build`, `npm run format:check`, and `npm test` (57/57 tests total across all 4 workspaces, including scheduling RBAC, recording consent gating for LiveKit room tokens, and Google Meet REST API `501` boundary) all passed.
  - Step 18: `npm run lint`, `npm run typecheck`, `npm run build`, `npm run format:check`, and `npm test` (61/61 tests total across all 4 workspaces, including curated opportunities filtering/saving, admin/mentor RBAC, and non-clinical cognitive game participation tracking) all passed.
  - Step 19: `npm run format`, `npm run lint`, `npm run typecheck`, `npm run build`, and `npm test` (60/60 tests total across all 4 workspaces: 7 in `@focusly/shared`, 34 in `@focusly/api`, 2 in `@focusly/worker`, 17 in `@focusly/web`, including CSP/security headers, CORS allowlist & CSRF origin enforcement, privacy export/account deletion, and AI safety/low-evidence evaluation) all passed.
  - Step 20: `npm run format`, `npm run lint`, `npm run typecheck`, `npm run build`, and `npm test` (62/62 tests total across all 4 workspaces: 7 in `@focusly/shared`, 35 in `@focusly/api`, 2 in `@focusly/worker`, 18 in `@focusly/web`, including closed-beta KPI telemetry aggregation, AI hallucination review workflow, expansion gate checks, and admin Beta Evaluation UI) all passed.
- **Known Issues / Gaps Identified in Phase A:**
  1. Primary PDF references an _"uploaded 16-page Focusly requirements document"_ (containing detailed stream-to-career mappings, durations, and baseline question specifics) and an _"accompanying PowerPoint"_ (containing 20 detailed prompts). Neither file is present in `e:\smart_learning`. Initial catalogue seed data for the 10 streams will need to be authored or provided before Step 6/7.
  2. Architecture PDF was located at `e:\smart_learning\Focusly_End_to_End_System_Architecture_and_20_Step_Plan.pdf` rather than `docs/System_Architecture.pdf`.
  3. External API credentials (MongoDB Atlas, Gemini, YouTube, Google OAuth/Meet, LiveKit, S3, Email) and local Ollama GPU/hardware capacity are not yet provisioned/benchmarked.

---

## 12. Pending Tasks

- Provision production/staging external credentials (MongoDB Atlas, Redis, Gemini, YouTube, Google OAuth/Meet, LiveKit, S3, Email) and run closed-beta launch using `docs/CLOSED_BETA_LAUNCH_AND_EVALUATION.md`.
