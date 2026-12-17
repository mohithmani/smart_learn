# FOCUSLY — Agent & Engineering Execution Rules (`AGENTS.md`)

This file governs all AI-assisted and human engineering work on FOCUSLY.

---

## 1. Mandatory Pre-Task Protocol

Before modifying any file or writing code:

1. Read `PROJECT_CONTEXT.md` and inspect existing repository files.
2. Confirm which **single development stage** is currently approved by the user.
3. Preserve the approved architecture:
   - **Frontend:** React + Vite + TypeScript + Tailwind CSS + React Router + TanStack Query + Zustand
   - **Backend:** Node.js + Express + TypeScript + Mongoose + Zod
   - **Data/Jobs:** MongoDB Atlas (+ Vector Search) + Redis + BullMQ
   - **AI:** Provider adapters for Ollama (Gemma 3 4B) and Gemini API
   - **Media/Meetings:** YouTube Data API v3, YouTube IFrame API, Google Meet REST API, LiveKit

---

## 2. Strict Approval & Scope Boundaries

- **One Stage Per Approval:** Never implement two stages in one cycle, skip stages, or begin the next stage automatically.
- **No Unapproved Architecture Changes:** Do not swap approved technologies without explicit user approval.
- **No Fabricated Integrations:** Never invent API keys, claim external integrations work without real credentials, hard-code secrets, or use mock data in production code paths. If credentials or approvals are missing, build a clearly labelled adapter/configuration boundary and document manual setup.
- **Quality & Security Baseline:** Every stage must include input validation (Zod), authorization/ownership checks, proper error handling, meaningful tests, typechecking, and build verification.
- **Safe AI Rules:** Never let an LLM be the sole authority for high-stakes grading; never execute model-generated code; defend against prompt injection; require explicit consent before sending learner data to external AI models.

---

## 3. Required Post-Stage Workflow

After completing an approved stage:

1. Run lint, typecheck, unit/integration tests, and build.
2. Verify UI/API behavior where applicable.
3. Update `PROJECT_CONTEXT.md` and `DEVELOPMENT_PLAN.md` with completed work, architectural decisions, test results, and known issues.
4. Present the structured **Stage Completion Report** ending with:
   `STAGE COMPLETED — AWAITING USER APPROVAL`
   and ask for explicit approval for the next stage.
5. **STOP** and wait for the user's explicit approval.
