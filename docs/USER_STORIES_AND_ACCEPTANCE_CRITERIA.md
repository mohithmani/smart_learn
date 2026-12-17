# FOCUSLY — User Stories & Testable Acceptance Criteria

**Stage:** Step 2 — Requirements and User Journeys  
**Format:** User Stories (`US-01` .. `US-20`) with testable **Given / When / Then** outcomes covering MVP, Release 2, and Release 3.

---

## 1. Registration & Authentication (MVP — Step 05)

### `US-01`: Learner Registration & Email Verification

**As a** new learner, **I want to** register with my email and password and verify my email, **so that** my learning profile and progress are securely tied to my account.

- **Given** a valid, unregistered email and a password meeting complexity rules, **When** I submit `POST /api/v1/auth/register`, **Then** the system hashes the password with Argon2id/bcrypt, creates a `users` record with `emailVerified: false`, sends a verification token, and never returns the password hash.
- **Given** an unverified account and a valid verification token, **When** I submit `POST /api/v1/auth/verify-email`, **Then** `emailVerified` becomes `true` and the token is invalidated.
- **Given** an already-registered normalized email (case-insensitive), **When** I attempt to register again, **Then** the API returns `409 Conflict` with a safe error message.

### `US-02`: Login, Token Rotation, Logout & Password Reset

**As a** registered user, **I want to** log in, stay authenticated securely, reset forgotten passwords, and log out, **so that** my account remains protected.

- **Given** valid verified credentials, **When** I submit `POST /api/v1/auth/login`, **Then** the API returns a short-lived JWT access token and sets an `HttpOnly`, `Secure`, `SameSite` refresh cookie.
- **Given** a valid refresh cookie, **When** I call `POST /api/v1/auth/refresh`, **Then** the old refresh token is invalidated (rotated) and a new access/refresh pair is issued.
- **Given** an authenticated session, **When** I call `POST /api/v1/auth/logout`, **Then** the refresh token is revoked and the cookie is cleared.
- **Given** a valid reset token from `POST /api/v1/auth/forgot-password`, **When** I submit `POST /api/v1/auth/reset-password`, **Then** my password hash is updated and prior refresh tokens are revoked.

### `US-03`: RBAC & Ownership Enforcement

**As a** platform operator, **I want** role-based access control and ownership checks on every endpoint, **so that** unauthorized users cannot read or modify another learner's data.

- **Given** Learner A's access token, **When** Learner A requests Learner B's profile, mastery, roadmap, or assessment attempt, **Then** the API returns `403 Forbidden` (or `404` where appropriate) and logs the unauthorized attempt.

---

## 2. Learner Onboarding & Course Enrolment (MVP — Steps 06 & 07)

### `US-04`: Stream-Led or Standalone Onboarding

**As a** learner, **I want to** choose an educational stream, specialization, and career purpose—or skip stream selection and enrol in an independent course, **so that** my learning matches my goals.

- **Given** an authenticated learner, **When** I submit `PUT /api/v1/learners/me/profile` with `locale`, `timezone`, `educationLevel`, `accessibility` prefs, and either `(streamId, specializationId, careerPathId)` or `standaloneMode: true`, **Then** the profile is persisted and validated with Zod.
- **Given** an onboarding learner who skips stream selection, **When** I browse `GET /api/v1/catalog/courses`, **Then** I can enrol in any published standalone course without being forced to pick a stream.

### `US-05`: Course Enrolment & Catalogue Browsing

**As a** learner, **I want to** explore the 10 streams, specializations, career paths (with regional/currency metadata), and standalone courses, **so that** I can enrol in relevant learning.

- **Given** published catalogue data, **When** I query `/api/v1/catalog/streams`, `/specializations`, `/careers`, and `/courses`, **Then** only `published` items are returned with region, currency, source, and `lastReviewedAt` metadata.
- **Given** a published course, **When** I enrol in it, **Then** my enrolment is recorded and reflected in **My Learning** and my active roadmap options.

---

## 3. Baseline Assessment & Mastery Updates (MVP — Steps 08 & 09)

### `US-06`: Diagnostic Baseline Assessment

**As a** learner, **I want to** complete a baseline assessment with easy, medium, and difficult questions, **so that** the platform knows my starting strengths and gaps.

- **Given** a target course or career goal, **When** I call `POST /api/v1/assessments/diagnostic`, **Then** the system generates a versioned diagnostic assessment mapped to concepts and returns questions without exposing answer keys.
- **Given** a submitted attempt (`POST /api/v1/assessments/:id/attempts`), **When** the system scores it, **Then** objective items are scored deterministically, free-text items are evaluated against explicit rubrics (never solely by an ungrounded LLM for high-stakes decisions), and raw answers are stored separately from derived mastery.

### `US-07`: Explainable Concept Mastery & Progress Updates

**As a** learner, **I want to** view concept-level mastery with evidence, confidence, and trend, **so that** I understand why recommendations are made and can challenge or retry evaluations.

- **Given** a scored assessment or completed lesson checkpoint, **When** I request `GET /api/v1/learners/me/mastery` or `GET /api/v1/progress/me`, **Then** I see per-concept mastery score, confidence, `lastAssessedAt`, trend, and links to the underlying evidence.
- **Given** a learner who disagrees with a rubric score, **When** I submit a reassessment/appeal request, **Then** the item is queued for instructor/rubric review without silently overwriting audit history.

---

## 4. Personalized Roadmap (MVP — Step 10)

### `US-08`: Dependency-Aware Editable Roadmap

**As a** learner, **I want** a personalized roadmap with prerequisites, milestones, and editable pace, **so that** I can follow a structured path at my own speed.

- **Given** my goal, baseline mastery, and weekly available time, **When** I call `POST /api/v1/roadmaps/generate`, **Then** the system builds a dependency-aware sequence of concepts, practice, and milestones respecting deterministic prerequisites.
- **Given** an active roadmap, **When** I edit my weekly pace or learning goal (`PATCH /api/v1/roadmaps/:id/items/:itemId`), **Then** a new roadmap version is created and all previously completed progress is preserved.

---

## 5. AI Lesson Workspace & Tutor (MVP — Steps 11, 12, 13)

### `US-09`: Structured Lesson Completion

**As a** learner, **I want to** work through lessons with clear objectives, explanations, examples, checkpoints, and recaps, **so that** I build verifiable understanding.

- **Given** an enrolled course lesson, **When** I start a session (`POST /api/v1/lessons/:id/sessions`) and complete its checkpoints, **Then** the session state is saved, lesson completion is recorded, and my progress dashboard updates.

### `US-10`: Grounded AI Tutor (Local Gemma + Gemini + RAG)

**As a** learner, **I want to** ask the AI tutor questions grounded in approved course sources, **so that** I receive accurate, safe explanations with citations.

- **Given** an authenticated learner with AI consent, **When** I send `POST /api/v1/tutor/messages`, **Then** the AI Gateway retrieves approved RAG passages, routes routine tutoring to local Gemma 3 4B (or Gemini only for explicitly permitted external discovery), validates structured JSON output, and returns citations plus a "not enough evidence" notice if retrieval is weak.
- **Given** retrieved documents containing prompt-injection text, **When** the AI Gateway builds the prompt, **Then** untrusted document instructions are isolated/sanitized and no model-generated code is ever executed.

---

## 6. YouTube Video Learning & Timestamp Q&A (MVP — Step 14)

### `US-11`: Embedded YouTube Playback & Timestamp-Aware Q&A

**As a** learner, **I want to** watch embedded YouTube videos, pause at any moment, and ask a question with the exact timestamp, **so that** I get contextual help without leaving the lesson.

- **Given** a curated or searched YouTube video (`GET /api/v1/videos/search`), **When** I open it in the lesson player, **Then** it plays via the official YouTube IFrame Player API with required branding/controls intact and stores only `videoId`, channel, duration, title, and attribution.
- **Given** a paused video at timestamp `t`, **When** I submit `POST /api/v1/videos/:videoId/analyze` with my question and `timestampSeconds: t`, **Then** the system uses only legitimately available/authorized transcripts (or permitted metadata/learner notes if unavailable) to answer and cites the timestamp.

---

## 7. Admin Content Management (MVP — Step 07)

### `US-12`: Admin Catalogue, Content & Audit Management

**As an** admin, **I want to** manage streams, specializations, career paths, courses, lessons, question banks, and user roles, **so that** platform content stays accurate and governed.

- **Given** an `admin` token, **When** I perform CRUD on `/api/v1/admin/catalog/*`, `/admin/content/*`, or `/admin/users/*`, **Then** changes are validated with Zod, persisted, and recorded in `auditLogs` with actor, action, target, and timestamp.
- **Given** a non-admin token (`learner`, `instructor`, `mentor`), **When** calling any `/api/v1/admin/*` route, **Then** the API returns `403 Forbidden`.

---

## 8. Release 2 User Stories (Whiteboard, Multimodal, Projects)

### `US-13`: Structured AI Whiteboard (Step 13)

**As a** learner, **I want to** view AI-generated diagrams/equations on a structured whiteboard and save my annotations, **so that** visual concepts are easier to grasp.

- **Given** an AI whiteboard request, **When** the model responds, **Then** the backend validates a structured scene JSON (`shapes`, `arrows`, `text`, `equations`)—never executable code—and renders it via SVG/Canvas with snapshot saving.

### `US-14`: Image, Document OCR & Voice Support (Step 15)

**As a** learner, **I want to** upload study images/documents securely and use voice input/output with explicit consent, **so that** I can learn across modalities.

- **Given** a file upload request (`POST /api/v1/uploads/presign`), **When** MIME type and size pass validation, **Then** a signed S3 URL is issued, malware scanning runs before processing, Gemma vision/OCR preserves uncertainty for handwriting, and voice features activate only after explicit microphone consent.

### `US-15`: Practical Projects, Spaced Practice & Cumulative Assessments (Step 16)

**As a** learner, **I want to** submit practical projects and coding tasks with deterministic tests and rubric feedback, **so that** I build real-world skill evidence.

- **Given** a project or coding submission (`POST /api/v1/submissions`), **When** evaluated via deterministic test cases and explicit rubrics, **Then** mastery updates only after evaluation and provides actionable feedback plus an appeal/retry path.

---

## 9. Release 3 User Stories (Live Meetings, Opportunities, Games, Governance)

### `US-16`: Live Classes & Meeting Scheduling (Step 17)

**As an** instructor or mentor, **I want to** schedule live classes using LiveKit (native UI) or Google Meet spaces, **so that** learners can collaborate live with clear consent.

- **Given** an authorized host (`instructor`/`mentor`/`admin`), **When** I call `POST /api/v1/meetings` and either `POST /api/v1/meetings/:id/join-token` (LiveKit) or `POST /api/v1/meetings/:id/google-meet-space` (Google Meet REST API), **Then** participants receive short-lived room tokens or official Meet join links, host/waiting-room controls are enforced, and recording/transcription requires explicit participant consent.

### `US-17`: Career Opportunities Discovery (Step 18)

**As a** learner, **I want to** browse and save curated hackathons, internships, and competitions, **so that** I can apply my skills to real opportunities.

- **Given** curated or partner-API listings (`GET /api/v1/opportunities`), **When** I view or save an opportunity (`POST /api/v1/opportunities/:id/save`), **Then** the UI displays official source, date, eligibility, and expiry without broken external links.

### `US-18`: Optional Cognitive Games (Step 18)

**As a** learner, **I want to** play short optional mind-training games, **so that** I can practice focus and reasoning without clinical labeling.

- **Given** an optional cognitive game session, **When** I complete it, **Then** participation and skill evidence are recorded without making clinical or psychometric diagnoses.

### `US-19`: Moderation & Safeguarding (Steps 17 & 19)

**As a** moderator, **I want to** review flagged content and enforce safeguarding policies, **so that** youth learners remain safe.

- **Given** a flagged tutor message or meeting report, **When** I take a moderation action, **Then** the action and rationale are logged in `auditLogs` and affected content/accounts are restricted immediately.

### `US-20`: Data Export, Deletion & Beta Telemetry (Steps 19 & 20)

**As a** learner or operator, **I want** GDPR-style data export/deletion workflows and anonymized beta quality metrics, **so that** privacy is respected and learning outcomes are measurable.

- **Given** an authenticated learner requesting account export or deletion, **When** confirmed, **Then** personal data is exported or erased/anonymized according to retention policy while preserving anonymized audit integrity.
