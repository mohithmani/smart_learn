# FOCUSLY — Closed Beta Launch, Evaluation & Continuous Improvement

## 1. Closed Beta Scope

- Launch with a curated subset of the 10-stream catalogue (e.g., Technology & Software, Data Science & AI, Business & Entrepreneurship) and verified RAG sources.
- Enable local Gemma 3 4B as default tutor provider with opt-in Gemini cloud fallback.

## 2. Core Evaluation KPIs (Tracked via `/api/v1/telemetry`)

| Metric                      | Target Gate          | Measurement Source                             |
| :-------------------------- | :------------------- | :--------------------------------------------- |
| Onboarding completion rate  | `>= 60%`             | `onboarding_started` vs `onboarding_completed` |
| Diagnostic reliability      | `>= 85%`             | `diagnostic_completed` (`diagnosticReliable`)  |
| Lesson completion rate      | `>= 50%`             | `lesson_started` vs `lesson_completed`         |
| Mastery gain                | `> 0` positive trend | `mastery_updated` (`masteryDelta`)             |
| AI tutor median latency     | `< 3000 ms`          | `ai_tutor_turn` (`latencyMs`)                  |
| Estimated AI cost / learner | Within beta budget   | `ai_tutor_turn` (`estimatedCostUsd`)           |
| Accessibility pass rate     | `>= 90%`             | `accessibility_check` (`accessibilityPassed`)  |
| Open AI hallucination flags | `0` unresolved       | `POST /api/v1/telemetry/ai-reviews`            |

## 3. Continuous Improvement Loop

1. Triage all flagged AI responses in `/admin/beta-evaluation` (`PATCH /api/v1/telemetry/admin/ai-reviews/:reviewId`).
2. Add missing authoritative sources to the RAG index (`/api/v1/resources/admin`) when `verified_hallucination` flags reveal retrieval gaps.
3. Gate catalogue expansion on `readyForExpansion === true` in `GET /api/v1/telemetry/admin/summary`.
