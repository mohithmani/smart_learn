# FOCUSLY — Database Design

Primary Operational Database: **MongoDB Atlas** (via **Mongoose** ODM).  
Vector Search: **MongoDB Atlas Vector Search** for RAG embeddings and source retrieval.  
Cache, Rate Limiting & Queues: **Redis** + **BullMQ**.

---

## 1. Design & Governance Principles

- **Reference vs. Embed:** Reference catalogue entities by `ObjectId`; embed only bounded data that is read and updated together.
- **Auditability:** Keep assessment evidence and mastery history auditable. Separate raw learner answers from derived mastery records.
- **Security & Privacy:** Never store plaintext passwords (use Argon2id or bcrypt). Apply retention controls to `lessonSessions` and `tutorMessages`. Support account data export and deletion workflows.
- **Mandatory Indexes:**
  - `userId + createdAt` (on learner activity, attempts, sessions, notifications)
  - `courseId + status` (on modules, lessons, roadmaps, enrollments)
  - `learnerId + conceptId` (on `masteryRecords`)
  - Unique normalized `email` (on `users`)

---

## 2. Core Collections

| Collection Group       | Collections                                        | Purpose & Key Fields                                                                                                                                                                            |
| ---------------------- | -------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Identity**           | `users`                                            | Normalized unique email, password hash (Argon2id/bcrypt), email verification state, roles (`learner`, `instructor`, `mentor`, `moderator`, `admin`), status, consent flags, locale, timestamps. |
| **Learner Profile**    | `learnerProfiles`                                  | `userId`, education level, stream, specialization, career purpose, preferred language, timezone, accessibility preferences, learning goals.                                                     |
| **Catalogue**          | `streams`, `specializations`, `careerPaths`        | Versioned catalogue entities with regional metadata, currency, source, and `lastReviewedAt`.                                                                                                    |
| **Curriculum**         | `courses`, `modules`, `lessons`, `concepts`        | Curriculum hierarchy, prerequisites, learning outcomes, content references, publishing state (`draft`, `published`, `archived`).                                                                |
| **Assessments**        | `questionBanks`, `questions`, `assessmentAttempts` | Versioned questions (easy/medium/difficult), rubrics, answer keys, learner raw answers, scoring evidence, reviewer, timestamps.                                                                 |
| **Mastery**            | `masteryRecords`                                   | Per-user concept mastery score, confidence level, evidence references, last assessed date, trend, and update history.                                                                           |
| **Roadmaps**           | `roadmaps`, `roadmapItems`, `milestones`           | Goal-specific learning plans, deterministic dependencies, due dates, pace, status, and version history (preserving prior progress).                                                             |
| **AI & Tutoring**      | `lessonSessions`, `tutorMessages`                  | Structured lesson sessions (objectives, checkpoints, recap), whiteboard snapshots/annotations, assistant turns, citations, feedback, retention TTLs.                                            |
| **RAG & Media**        | `resources`, `videos`, `transcripts`               | Approved source metadata (URL, title, publisher, retrieval date), rights/availability status, YouTube video IDs, authorized transcript provenance, vector embeddings.                           |
| **Live Meetings**      | `meetings`, `meetingParticipants`                  | Provider (`livekit` \| `google_meet`), room or Meet space ID, join URL, host, schedule, recording/transcription consent metadata.                                                               |
| **Practical & Career** | `projects`, `submissions`, `opportunities`         | Practical tasks, rubrics, learner submissions, evaluation evidence, external opportunity URLs, provider, eligibility, expiry dates.                                                             |
| **Operations**         | `notifications`, `auditLogs`                       | Notification delivery state, security events, and privileged administrative actions.                                                                                                            |

---

## 3. Redis & BullMQ Usage

- **Redis:** Session/refresh-token blocklist or state, API rate-limiting counters, cached public catalogue queries.
- **BullMQ Queues (executed in `apps/worker`):**
  - Video metadata ingestion
  - Authorized transcript processing
  - Document chunking & embedding generation
  - Document OCR processing
  - Transactional email & notifications
  - Report generation & scheduled progress summaries
  - Dead-letter queue (DLQ) handling with idempotent retries
