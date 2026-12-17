# FOCUSLY — API Specification

Base URL: `/api/v1`  
Transport: HTTPS REST API (Express.js + TypeScript) + Socket.IO for real-time events, chat, and presence.  
Validation: All request bodies, query parameters, and path parameters validated with **Zod**.  
Security: JWT access tokens (short-lived), HttpOnly/Secure/SameSite refresh token cookies (rotated), RBAC, resource-ownership checks on every learner-specific endpoint, rate limiting, CORS allowlist, CSRF protection where cookie auth is used.

---

## 1. Authentication (`/auth`) — Step 05

| Method | Endpoint                | Description                                                | Auth           |
| ------ | ----------------------- | ---------------------------------------------------------- | -------------- |
| `POST` | `/auth/register`        | Register new user with email & password                    | Public         |
| `POST` | `/auth/verify-email`    | Verify email address using token                           | Public         |
| `POST` | `/auth/login`           | Authenticate user, issue access token & set refresh cookie | Public         |
| `POST` | `/auth/refresh`         | Rotate refresh token and issue new access token            | Refresh Cookie |
| `POST` | `/auth/logout`          | Revoke refresh token and clear cookie                      | Authenticated  |
| `POST` | `/auth/forgot-password` | Request password reset email                               | Public         |
| `POST` | `/auth/reset-password`  | Reset password with valid reset token                      | Public         |
| `GET`  | `/auth/me`              | Get current authenticated user summary & roles             | Authenticated  |

---

## 2. Onboarding & Catalogue (`/catalog`, `/learners`) — Steps 06 & 07

| Method | Endpoint                               | Description                                                          | Auth            |
| ------ | -------------------------------------- | -------------------------------------------------------------------- | --------------- |
| `GET`  | `/catalog/streams`                     | List educational streams                                             | Public / Auth   |
| `GET`  | `/catalog/streams/:id/specializations` | List specializations for a stream                                    | Public / Auth   |
| `GET`  | `/catalog/specializations/:id/careers` | List career paths for a specialization                               | Public / Auth   |
| `GET`  | `/catalog/courses`                     | Search/filter standalone and stream courses                          | Public / Auth   |
| `PUT`  | `/learners/me/profile`                 | Create or update learner profile, stream, goals, accessibility prefs | Learner (Owner) |

---

## 3. Assessment & Mastery (`/assessments`, `/learners`) — Steps 08 & 09

| Method | Endpoint                    | Description                                                    | Auth            |
| ------ | --------------------------- | -------------------------------------------------------------- | --------------- |
| `POST` | `/assessments/diagnostic`   | Start/generate a diagnostic assessment for learner goal/course | Learner         |
| `GET`  | `/assessments/:id`          | Get assessment details & questions (without answer keys)       | Learner (Owner) |
| `POST` | `/assessments/:id/attempts` | Submit assessment answers for hybrid scoring                   | Learner (Owner) |
| `GET`  | `/learners/me/mastery`      | Get concept-level mastery, confidence, evidence & trend        | Learner (Owner) |

---

## 4. Roadmap & Learning (`/roadmaps`, `/lessons`, `/tutor`) — Steps 10, 11, 12, 13

| Method  | Endpoint                      | Description                                             | Auth            |
| ------- | ----------------------------- | ------------------------------------------------------- | --------------- |
| `POST`  | `/roadmaps/generate`          | Generate dependency-aware personalized roadmap          | Learner         |
| `GET`   | `/roadmaps/me`                | Retrieve active learner roadmap & version history       | Learner (Owner) |
| `PATCH` | `/roadmaps/:id/items/:itemId` | Update roadmap item status, pace, or goal               | Learner (Owner) |
| `POST`  | `/lessons/:id/sessions`       | Start or resume a structured lesson session             | Learner         |
| `POST`  | `/tutor/messages`             | Send question to AI Tutor (routed via AI Gateway + RAG) | Learner         |

---

## 5. Resources & Media (`/resources`, `/videos`, `/uploads`, `/images`) — Steps 12, 14, 15

| Method | Endpoint                   | Description                                                       | Auth          |
| ------ | -------------------------- | ----------------------------------------------------------------- | ------------- |
| `GET`  | `/resources/search`        | Search approved educational resources (RAG / Gemini discovery)    | Learner       |
| `GET`  | `/videos/search`           | Search educational videos via YouTube Data API v3                 | Learner       |
| `POST` | `/videos/:videoId/analyze` | Timestamp-aware video Q&A / authorized transcript summary         | Learner       |
| `POST` | `/uploads/presign`         | Generate signed upload URL for object storage (MIME/size checked) | Authenticated |
| `POST` | `/images/ask`              | Submit image/OCR question for Gemma vision / OCR pipeline         | Learner       |

---

## 6. Meetings (`/meetings`) — Step 17

| Method | Endpoint                          | Description                                           | Auth                        |
| ------ | --------------------------------- | ----------------------------------------------------- | --------------------------- |
| `POST` | `/meetings`                       | Schedule a live class or mentoring session            | Instructor / Mentor / Admin |
| `GET`  | `/meetings`                       | List accessible meetings for current user             | Authenticated               |
| `GET`  | `/meetings/:id`                   | Get meeting metadata, consent state, and join details | Participant / Host          |
| `POST` | `/meetings/:id/join-token`        | Issue short-lived LiveKit room token                  | Participant / Host          |
| `POST` | `/meetings/:id/google-meet-space` | Create/manage Google Meet space via Meet REST API     | Host / Admin                |

---

## 7. Progress, Submissions & Opportunities (`/submissions`, `/progress`, `/opportunities`) — Steps 16 & 18

| Method | Endpoint                  | Description                                              | Auth            |
| ------ | ------------------------- | -------------------------------------------------------- | --------------- |
| `POST` | `/submissions`            | Submit practical project or scenario work for evaluation | Learner         |
| `GET`  | `/progress/me`            | Retrieve learner progress dashboard metrics              | Learner (Owner) |
| `GET`  | `/opportunities`          | List curated hackathons, internships, and competitions   | Authenticated   |
| `POST` | `/opportunities/:id/save` | Save/bookmark an opportunity for the learner             | Learner         |

---

## 8. Admin & Governance (`/admin`) — Steps 07, 19

| Method | Endpoint           | Description                                                         | Auth                     |
| ------ | ------------------ | ------------------------------------------------------------------- | ------------------------ |
| `*`    | `/admin/catalog/*` | CRUD streams, specializations, career paths, courses, concepts      | Admin                    |
| `*`    | `/admin/content/*` | Manage lessons, question banks, approved RAG sources, opportunities | Admin / Content Reviewer |
| `*`    | `/admin/users/*`   | User management, role assignments, moderation                       | Admin                    |
| `GET`  | `/admin/audit`     | Query privileged action audit logs                                  | Admin                    |

---

## 9. Real-Time Events (Socket.IO) — Steps 13 & 17

- **Namespaces / Rooms:** Lesson sessions, live class presence, chat, and notifications.
- **Auth:** Authenticated handshake verifying JWT access token and room authorization before joining.
