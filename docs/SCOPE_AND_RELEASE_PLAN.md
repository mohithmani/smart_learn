# FOCUSLY — Scope & Release Plan

**Stage:** Step 1 — Project Foundation and Scope  
**Primary Reference:** `Focusly_End_to_End_System_Architecture_and_20_Step_Plan.pdf` (§2, §3, §18, §21)

---

## 1. Release Strategy

FOCUSLY avoids building every feature simultaneously. We ship a coherent, verifiable **MVP learning loop** first, measure whether learners actually improve, and then layer on high-cost real-time, multimodal, and ecosystem integrations in **Release 2** and **Release 3**.

---

## 2. Feature Matrix: MVP vs. Later Releases

| Domain                      | MVP (First Usable Release)                                                                                                                    | Release 2 (Multimodal & Practice)                                                                                      | Release 3 (Live, Ecosystem & Scale)                                                                      |
| --------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| **Identity & Access**       | Email/password registration, verification, login, logout, password reset, refresh token rotation, RBAC, optional Google OAuth boundary        | Notification preferences & delivery                                                                                    | Multi-region compliance & minor/guardian consent workflows                                               |
| **Onboarding & Profile**    | Profile, locale, timezone, education level, stream/specialization or standalone course path, career purpose, accessibility prefs              | Expanded personalization signals                                                                                       | Multilingual UI & localized content expansion                                                            |
| **Catalogue**               | Admin-managed 10 streams, specializations, career paths, standalone courses, modules, lessons, concepts, regional/currency metadata           | Enriched prerequisite graphs                                                                                           | Partner-synced external qualifications                                                                   |
| **Assessment & Mastery**    | Diagnostic baseline assessment (easy/medium/difficult), hybrid scoring (objective + rubric), concept-level mastery with evidence & confidence | Practical projects, topic quizzes, spaced practice, cumulative assessments, appeal/retry flow                          | Advanced analytics & cohort benchmarks                                                                   |
| **Roadmap**                 | Dependency-aware personalized roadmap with prerequisites, milestones, editable pace, and version history                                      | Adaptive recommendations from ongoing performance                                                                      | Career-milestone & opportunity alignment                                                                 |
| **AI & Lesson Workspace**   | Lesson workspace (objectives, explanation, checkpoints, recap), AI Tutor via AI Gateway (Gemma 3 4B + Gemini discovery + Atlas Vector RAG)    | Structured AI whiteboard (validated SVG/Canvas JSON scene model), image uploads, OCR & Gemma vision, STT/TTS voice I/O | AI evaluation & hallucination monitoring at scale                                                        |
| **Video Learning**          | Embedded YouTube playback (IFrame API), YouTube Data API v3 search/metadata, timestamp-aware Q&A, lawful/authorized transcript summaries      | Deep video-to-concept linking                                                                                          | Offline/low-bandwidth media caching strategies                                                           |
| **Live Classes & Meetings** | _Out of scope_                                                                                                                                | _Out of scope_                                                                                                         | LiveKit/WebRTC native meeting UI, Google Meet REST API space creation/links, separate Google Meet Add-on |
| **Opportunities & Games**   | _Out of scope_                                                                                                                                | _Out of scope_                                                                                                         | Curated hackathons/internships/competitions, optional cognitive games (non-clinical)                     |
| **Admin & Operations**      | Basic admin CRUD for streams, specializations, careers, courses, lessons, question banks, and user moderation                                 | Content review queues & audit dashboards                                                                               | Full CI/CD staging/prod, load/security/accessibility suites, closed beta telemetry                       |

---

## 3. Explicit MVP Non-Goals

To protect delivery focus and code quality, the following are **explicitly excluded from MVP** and deferred to Release 2 or Release 3:

1. Real-time audio/video rooms (LiveKit) or Google Meet space creation / Meet Add-on.
2. Arbitrary executable code generation or unvalidated whiteboard rendering.
3. Image uploads, OCR, handwriting recognition, or speech-to-text / text-to-speech.
4. Cognitive mind-training games and external hackathon/internship partner feeds.
5. Payment processing, subscriptions, instructor payouts, or maps integrations.

---

## 4. MVP End-to-End Acceptance Criteria Baseline

1. A new learner can register, verify email, log in, log out, and reset a password.
2. A learner can choose an educational stream and specialization, or skip stream selection and enrol in an independent course.
3. A learner can set a career purpose and view relevant career pathways from the catalogue.
4. A learner can complete a diagnostic assessment and see concept-level strengths and gaps with evidence.
5. The system generates a roadmap with prerequisites, milestones, and editable pace.
6. A learner can open a lesson, ask the AI tutor questions, and see grounded explanations.
7. A learner can play an embedded YouTube video, pause it, and submit a question with the current timestamp.
8. Lesson and assessment completion update the progress dashboard and mastery history.
9. Admin can manage streams, specializations, careers, courses, lessons, and question banks.
10. Unauthorized users cannot read or modify another learner's private data.
