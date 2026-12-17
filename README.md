# FOCUSLY

> **AI-Powered Personalized Learning & Career Development Platform**

FOCUSLY is a long-term education and career-development platform designed to help youth worldwide identify career direction, assess current knowledge, follow an adaptive learning roadmap, learn with AI and trusted resources, collaborate live, and build evidence of practical skills.

**Central Learning Loop:**
`Discover goals -> assess knowledge -> build a roadmap -> learn -> practise -> assess -> update mastery -> discover opportunities -> repeat`

---

## Release Scope Summary

FOCUSLY is built incrementally across three planned releases over 20 sequential development stages:

- **MVP (First Usable Release):** Authentication, learner onboarding, 10-stream & specialization/career catalogue, standalone course catalogue, baseline diagnostic assessment, concept-level learner mastery model, personalized editable roadmap, AI lesson workspace with approved RAG sources, embedded YouTube learning, progress dashboard, and basic admin content management.
- **Release 2:** Structured AI whiteboard (validated JSON scene model), image/document uploads with OCR & Gemma vision, voice input/output (STT/TTS), practical projects, cumulative assessments, adaptive recommendations, and notifications.
- **Release 3:** Live classes (LiveKit native meetings, Google Meet REST API space creation, Google Meet Add-on), career opportunities integrations, optional cognitive games, multilingual expansion, and advanced analytics.

See [docs/SCOPE_AND_RELEASE_PLAN.md](./docs/SCOPE_AND_RELEASE_PLAN.md) for detailed scope boundaries and MVP acceptance criteria.

---

## Approved Technology Stack

- **Frontend:** React.js, Vite, TypeScript, Tailwind CSS, React Router, TanStack Query, Zustand, Socket.IO client, YouTube IFrame Player API
- **Backend:** Node.js, Express.js, TypeScript, REST API (`/api/v1`), Zod, Mongoose, RBAC
- **Data & Background Jobs:** MongoDB Atlas (+ Vector Search), Redis, BullMQ
- **AI:** Provider-abstracted AI Gateway — Local Gemma 3 4B (via Ollama) + Gemini API + RAG
- **Live Media & Comms:** Socket.IO, YouTube Data API v3, Google Meet REST API, Google Meet Add-ons SDK, LiveKit / WebRTC
- **Infrastructure:** S3-compatible object storage, Docker, GitHub Actions CI/CD, Sentry / OpenTelemetry

---

## Project Documentation

| Document                                                                                       | Purpose                                                                  |
| ---------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| [PROJECT_CONTEXT.md](./PROJECT_CONTEXT.md)                                                     | Live architectural decisions, stage status, and environment requirements |
| [DEVELOPMENT_PLAN.md](./DEVELOPMENT_PLAN.md)                                                   | 20-stage sequential build plan and dependencies                          |
| [docs/SCOPE_AND_RELEASE_PLAN.md](./docs/SCOPE_AND_RELEASE_PLAN.md)                             | MVP vs Release 2/3 feature matrix and non-goals                          |
| [docs/USER_JOURNEYS.md](./docs/USER_JOURNEYS.md)                                               | Role-based journeys (Learner, Instructor, Mentor, Moderator, Admin)      |
| [docs/USER_STORIES_AND_ACCEPTANCE_CRITERIA.md](./docs/USER_STORIES_AND_ACCEPTANCE_CRITERIA.md) | User stories and testable Given/When/Then acceptance criteria            |
| [API_SPECIFICATION.md](./API_SPECIFICATION.md)                                                 | `/api/v1` REST and Socket.IO contract surface                            |
| [DATABASE_DESIGN.md](./DATABASE_DESIGN.md)                                                     | MongoDB Atlas collections, indexes, and Redis/BullMQ queues              |
| [INTEGRATION_REQUIREMENTS.md](./INTEGRATION_REQUIREMENTS.md)                                   | External APIs, adapter boundaries, and security guardrails               |
| [AGENTS.md](./AGENTS.md)                                                                       | Engineering execution rules and single-stage approval gates              |

---

## Development Governance

This repository follows a strict **single-stage approval workflow**. Each of the 20 stages in [DEVELOPMENT_PLAN.md](./DEVELOPMENT_PLAN.md) is implemented, tested, verified, and approved before the next stage begins.
