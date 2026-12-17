# FOCUSLY — 20-Stage Development Plan

This document defines the sequential 20-stage execution plan derived from `Focusly_End_to_End_System_Architecture_and_20_Step_Plan.pdf`.

> **Strict Execution Rule:** Only **one** stage may be executed per user approval cycle. Each stage must be implemented, tested, verified, and reported before requesting approval for the next stage.

---

## Release Grouping Overview

- **MVP (First Usable Release):** Authentication, learner onboarding, stream/specialization/career catalogue, standalone course catalogue, baseline assessment, learner mastery profile, roadmap, lesson workspace, AI tutor with approved knowledge sources, embedded YouTube playback, progress dashboard, admin content management.
- **Release 2:** Structured AI whiteboard, image uploads & OCR/vision, voice input/output, practical projects, cumulative assessments, adaptive recommendations, notifications.
- **Release 3:** Live classes (LiveKit native meetings, Google Meet space creation, Meet Add-on), opportunities integrations, cognitive games, multilingual expansion, advanced analytics.

---

## Detailed 20-Stage Sequence & Dependencies

| Step   | Title                                              | Release    | Key Deliverables & Scope                                                                                                                                                                                                                                    | Depends On       |
| ------ | -------------------------------------------------- | ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------- |
| **01** | **Project Foundation and Scope**                   | Foundation | Define MVP vs Release 2/3 scope, release boundaries, acceptance criteria baseline, and initial project documentation structure. _(Completed)_                                                                                                               | Phase A Approval |
| **02** | **Requirements and User Journeys**                 | Foundation | Document Learner, Instructor, Mentor, Moderator, and Admin journeys; convert features into user stories, acceptance criteria, and testable outcomes. _(Completed)_                                                                                          | Step 01          |
| **03** | **System Design and Repository Setup**             | Foundation | Scaffold monorepo (`apps/web`, `apps/api`, `apps/worker`, `packages/shared`, `infra`), TypeScript, ESLint, Prettier, `.env.example`, Docker Compose, GitHub Actions CI. _(Completed)_                                                                       | Step 02          |
| **04** | **UX Design System and Navigation**                | Foundation | Responsive design tokens, WCAG 2.2 AA accessible components, role-aware navigation (Dashboard, Explore, My Learning, Roadmap, AI Tutor, Live Classes, Opportunities, Games, Profile), low-bandwidth/mobile-first modes. _(Completed)_                       | Step 03          |
| **05** | **Authentication and Authorization**               | MVP        | Email/password registration, email verification, login, logout, password reset, Argon2id/bcrypt hashing, HttpOnly/Secure/SameSite refresh token rotation, short-lived JWT access tokens, RBAC, rate limiting, optional Google OAuth boundary. _(Completed)_ | Step 04          |
| **06** | **Learner Profile and Onboarding**                 | MVP        | Persist profile, locale, timezone, education level, stream, specialization, career purpose, preferred language, accessibility preferences; support standalone course selection without forcing a stream. _(Completed)_                                      | Step 05          |
| **07** | **Course and Career Catalogue**                    | MVP        | Admin-managed streams (10 initial streams), specializations, career paths, qualifications, durations, skills, courses, modules, lessons, concepts; region/currency/source/last-reviewed metadata. _(Completed)_                                             | Step 06          |
| **08** | **Baseline Knowledge Assessment**                  | MVP        | Diagnostic question banks mapped to outcomes/concepts; easy/medium/difficult items; versioned questions, answers, rubrics, attempts, evidence; hybrid scoring (objective + rubric). _(Completed)_                                                           | Step 07          |
| **09** | **Learner Knowledge Model**                        | MVP        | Concept-level mastery estimates with evidence, confidence, last-assessed date, and trend; separate raw answers from derived mastery; explainable recommendations and reassessment support. _(Completed)_                                                    | Step 08          |
| **10** | **Personalized Roadmap Engine**                    | MVP        | Dependency-aware sequence of concepts, practice, projects, and milestones based on goal, baseline, and available time; deterministic prerequisites + AI suggestions; editable goals/pace; roadmap versioning. _(Completed)_                                 | Step 09          |
| **11** | **AI Gateway and Local Gemma**                     | MVP        | Provider-abstracted AI service adapter; Ollama + Gemma 3 4B integration for private routine explanations, assessment drafting, and tutoring; JSON schema validation, prompt versioning, timeouts, retries, token budgets, moderation. _(Completed)_         | Step 03, Step 10 |
| **12** | **Gemini and Retrieval Grounding**                 | MVP        | Gemini API adapter for explicit cloud tasks (external resource discovery / fallback); RAG pipeline using MongoDB Atlas Vector Search over approved notes/docs; source metadata & citations; consent enforcement. _(Completed)_                              | Step 11          |
| **13** | **AI Lesson Workspace and Whiteboard**             | MVP / R2   | Lesson sessions (objectives, explanation, examples, checkpoints, recap); structured whiteboard scene model (shapes, arrows, text, equations) rendered with SVG/Canvas from validated scene JSON; snapshots & annotations. _(Completed)_                     | Step 11, Step 12 |
| **14** | **YouTube Learning Integration**                   | MVP        | Video discovery via YouTube Data API v3; playback via IFrame Player API; store video ID/channel/duration/title/attribution; timestamp-aware Q&A; lawful/authorized transcript summarization only. _(Completed)_                                             | Step 13          |
| **15** | **Image, Document and Voice Support**              | Release 2  | Signed-URL S3 object storage uploads, MIME/size validation, malware scan hook, retention; Gemma vision for image Q&A; OCR for text-heavy scans; STT/TTS provider adapter with explicit mic consent. _(Completed)_                                           | Step 11, Step 13 |
| **16** | **Assessment, Projects and Adaptive Feedback**     | Release 2  | Topic quizzes, spaced practice, cumulative assessments, practical scenario/project submissions; deterministic test cases for coding + transparent rubrics; mastery updates only post-evaluation; appeal/retry flow. _(Completed)_                           | Step 09, Step 15 |
| **17** | **Live Classes and Meetings**                      | Release 3  | LiveKit/WebRTC native meeting UI (SFU/TURN, short-lived room tokens, host controls, waiting room, moderation, screen share, recording consent); Google Meet REST API space creation/links; separate Google Meet Add-on architecture. _(Completed)_          | Step 05, Step 13 |
| **18** | **Career Opportunities and Cognitive Games**       | Release 3  | Curated/admin-imported hackathons, internships, and competitions (partner APIs or official links with source/date/eligibility); short optional cognitive games tracking participation/skill evidence without clinical claims. _(Completed)_                 | Step 07, Step 16 |
| **19** | **Security, Testing and Deployment**               | Release 3  | HTTPS, secrets manager, least privilege, CSRF protection, CORS allowlists, CSP, audit logs, backups, data export/deletion; unit, integration, E2E, accessibility, load, and AI evaluation suites; CI/CD staging & rollback. _(Completed)_                   | Steps 01–18      |
| **20** | **Release, Evaluation and Continuous Improvement** | Release 3  | Closed beta launch with limited catalogue; measure onboarding completion, diagnostic reliability, lesson completion, mastery gain, retention, latency, cost/learner, accessibility; review AI hallucinations before expansion. _(Completed)_                | Step 19          |

---

## MVP Acceptance Criteria (End-to-End First Release)

1. New learner can register, verify email, log in, log out, and reset password.
2. Learner can choose an educational stream and specialization, or skip stream selection and enrol in an independent course.
3. Learner can set a career purpose and view relevant career pathways from the catalogue.
4. Learner can complete a diagnostic assessment and see concept-level strengths and gaps with evidence.
5. System generates a roadmap with prerequisites, milestones, and editable pace.
6. Learner can open a lesson, ask the AI tutor questions, and see grounded explanations.
7. Learner can play an embedded YouTube video, pause it, and submit a question with the current timestamp.
8. Lesson and assessment completion update the progress dashboard and mastery history.
9. Admin can manage streams, specializations, careers, courses, lessons, and question banks.
10. Unauthorized users cannot read or modify another learner's private data.
