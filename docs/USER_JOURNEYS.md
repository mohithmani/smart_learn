# FOCUSLY — Role-Based User Journeys

**Stage:** Step 2 — Requirements and User Journeys  
**Roles Covered:** Learner, Instructor, Mentor, Moderator, Admin

---

## 1. Learner Journey

### 1.1 Discovery, Registration & Onboarding (MVP)

1. Learner lands on FOCUSLY, selects preferred language/locale, and registers with email and password (or optional Google OAuth where enabled).
2. Learner receives a verification email, verifies their account, and logs in.
3. Onboarding wizard captures education level, timezone, accessibility preferences (captions, high contrast, low-bandwidth mode), and learning goal:
   - **Stream-Led Path:** Selects one of the 10 initial educational streams -> specialization -> target career path.
   - **Independent Path:** Skips stream selection and browses standalone courses directly.

### 1.2 Baseline Assessment & Personalized Roadmap (MVP)

4. Learner takes a diagnostic baseline assessment containing easy, medium, and difficult items mapped to target concepts.
5. System evaluates objective items deterministically and open-ended items via explicit rubrics (with bounded AI assistance where configured), then generates an initial **Concept Mastery Profile** showing strengths, gaps, confidence, and evidence.
6. System generates a dependency-aware **Personalized Roadmap** with prerequisites, milestones, and target pace. Learner can adjust weekly time/pace or change goals without erasing prior progress.

### 1.3 Learning, AI Tutor & YouTube Video Q&A (MVP)

7. Learner opens a lesson in the **Lesson Workspace** (objectives, structured explanation, examples, checkpoints, recap).
8. Learner asks the **AI Tutor** questions; the AI Gateway routes routine/private queries to **Gemma 3 4B (Ollama)** grounded in approved RAG sources, displaying citations and uncertainty ("not enough evidence" when retrieval is weak).
9. Learner plays an embedded YouTube video via the official **IFrame Player**, pauses at a specific timestamp, and submits a timestamp-aware question.

### 1.4 Practice, Multimodal Support & Progress (MVP + Release 2)

10. Completing checkpoints, quizzes, and (in Release 2) practical projects, image/OCR questions, or voice interactions updates the **Progress Dashboard** and **Mastery History** with explainable evidence and a clear retry/appeal path.

### 1.5 Live Classes, Opportunities & Cognitive Games (Release 3)

11. Learner joins scheduled live classes via **LiveKit** (native Focusly UI with consent controls) or **Google Meet** join links.
12. Learner discovers curated hackathons, internships, and competitions, and optionally plays short non-clinical cognitive games.

---

## 2. Instructor Journey

1. **Authentication & Role Access:** Logs in with `instructor` role; accesses the **Instructor Console**.
2. **Curriculum & Assessment Authoring (MVP):** Creates/updates courses, modules, lessons, concept mappings, approved RAG notes, and versioned question banks (easy/medium/difficult items with explicit rubrics and coding test cases).
3. **Evaluation & Appeals (Release 2):** Reviews learner project submissions and assessment appeals; confirms or adjusts rubric scores and feedback (keeping human review over consequential decisions).
4. **Live Teaching (Release 3):** Schedules live classes, configures meeting provider (LiveKit room or Google Meet space), manages waiting room/moderation/screen share, and enforces explicit recording consent.

---

## 3. Mentor Journey

1. **Authentication & Role Access:** Logs in with `mentor` role.
2. **Mentee Oversight (MVP/R2):** Views assigned learners' roadmaps, concept mastery trends, and evidence (only for learners who have consented/enrolled in mentorship).
3. **Guidance & Goal Alignment:** Recommends pace adjustments, prerequisite refreshers, or relevant career opportunities.
4. **Mentoring Sessions (Release 3):** Schedules 1:1 or small-group sessions via LiveKit or Google Meet and records session notes subject to participant consent.

---

## 4. Moderator Journey

1. **Authentication & Role Access:** Logs in with `moderator` role.
2. **Safety & Content Review:** Reviews flagged AI tutor outputs, user-submitted content, uploaded files (Release 2), and live-class chat/incident reports (Release 3).
3. **Safeguarding & Minors:** Escalates child-safety or policy violations, suspends abusive accounts/sessions, and ensures every moderation action is recorded in `auditLogs` with rationale and timestamps.

---

## 5. Admin Journey

1. **Authentication & Role Access:** Logs in with `admin` role; accesses the **Admin Console**.
2. **Catalogue Governance (MVP):** Manages the 10 educational streams, specializations, career paths (with region, currency, source, and `lastReviewedAt` metadata), standalone courses, and concept graphs.
3. **Content & RAG Trust (MVP):** Approves/revokes RAG knowledge sources, YouTube channel/video curations, and (in Release 3) external opportunity listings.
4. **User & Security Governance (MVP + R3):** Assigns/revokes roles (`learner`, `instructor`, `mentor`, `moderator`, `admin`), handles data export/deletion requests, monitors AI/API quotas and latency, and audits privileged actions via `auditLogs`.
