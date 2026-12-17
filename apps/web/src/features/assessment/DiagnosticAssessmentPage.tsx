import type { AssessmentAttempt, CourseRecord, DiagnosticAssessment } from '@focusly/shared';
import { useQuery } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { PageSection } from '../../components/layout/PageSection.js';
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Select,
} from '../../components/ui/index.js';
import { ApiError, apiRequest } from '../../lib/apiClient.js';
import { useAuthStore } from '../../lib/authStore.js';

export function DiagnosticAssessmentPage() {
  const { accessToken, user } = useAuthStore();
  const [courseId, setCourseId] = useState('course-ts-fullstack');
  const [assessment, setAssessment] = useState<DiagnosticAssessment | null>(null);
  const [answers, setAnswers] = useState<
    Record<string, { selectedOptionId?: string; textAnswer?: string }>
  >({});
  const [attempt, setAttempt] = useState<AssessmentAttempt | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const coursesQuery = useQuery({
    queryKey: ['catalog', 'courses', 'diagnostic-list'],
    queryFn: () => apiRequest<{ courses: CourseRecord[] }>('/catalog/courses'),
  });

  async function handleStart() {
    setError(null);
    setAttempt(null);
    if (!accessToken) {
      setError('Please sign in to start a diagnostic assessment.');
      return;
    }
    setLoading(true);
    try {
      const res = await apiRequest<{ assessment: DiagnosticAssessment }>(
        '/assessments/diagnostic',
        {
          method: 'POST',
          accessToken,
          body: JSON.stringify({ courseId }),
        },
      );
      setAssessment(res.assessment);
      setAnswers({});
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to start diagnostic assessment');
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!assessment || !accessToken) return;
    setError(null);
    setLoading(true);
    try {
      const payload = {
        answers: assessment.questions.map((q) => ({
          questionId: q.id,
          ...(answers[q.id]?.selectedOptionId
            ? { selectedOptionId: answers[q.id]?.selectedOptionId }
            : {}),
          ...(answers[q.id]?.textAnswer ? { textAnswer: answers[q.id]?.textAnswer } : {}),
        })),
      };
      const res = await apiRequest<{ attempt: AssessmentAttempt }>(
        `/assessments/${assessment.id}/attempts`,
        {
          method: 'POST',
          accessToken,
          body: JSON.stringify(payload),
        },
      );
      setAttempt(res.attempt);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to submit attempt');
    } finally {
      setLoading(false);
    }
  }

  const courses = coursesQuery.data?.courses ?? [];

  return (
    <PageSection
      title="Baseline Knowledge Assessment"
      description="Evaluate your current strengths and concept gaps with easy, medium, and difficult items."
      stageTag="Step 08"
    >
      {!user && (
        <Alert tone="warning" title="Sign in required">
          <Link to="/login" className="font-semibold underline">
            Sign in
          </Link>{' '}
          to start and save your diagnostic assessment evidence.
        </Alert>
      )}

      {error && <Alert tone="error">{error}</Alert>}

      <Card>
        <CardHeader>
          <CardTitle>Select Target Course</CardTitle>
          <CardDescription>
            Combines deterministic objective scoring with transparent rubric evaluation
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap items-end gap-4">
          <div className="min-w-[240px] flex-1">
            <Select
              label="Course"
              value={courseId}
              onChange={(e) => setCourseId(e.target.value)}
              options={
                courses.length > 0
                  ? courses.map((c) => ({ value: c.id, label: c.title }))
                  : [
                      {
                        value: 'course-ts-fullstack',
                        label: 'Full-Stack TypeScript & API Engineering',
                      },
                    ]
              }
            />
          </div>
          <Button onClick={handleStart} disabled={loading}>
            {loading ? 'Loading...' : 'Start Diagnostic'}
          </Button>
        </CardContent>
      </Card>

      {assessment && !attempt && (
        <form onSubmit={handleSubmit} className="space-y-4">
          {assessment.questions.map((q, idx) => (
            <Card key={q.id}>
              <CardHeader>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <CardTitle>
                    Q{idx + 1}. {q.conceptName}
                  </CardTitle>
                  <div className="flex gap-1.5">
                    <Badge tone="brand">{q.difficulty}</Badge>
                    <Badge tone="neutral">v{q.version}</Badge>
                  </div>
                </div>
                <CardDescription>{q.prompt}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {q.type === 'mcq' && q.options ? (
                  <div className="space-y-2" role="radiogroup" aria-label={q.prompt}>
                    {q.options.map((opt) => (
                      <label
                        key={opt.id}
                        className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-800 hover:bg-slate-50"
                      >
                        <input
                          type="radio"
                          name={q.id}
                          value={opt.id}
                          checked={answers[q.id]?.selectedOptionId === opt.id}
                          onChange={() =>
                            setAnswers((prev) => ({
                              ...prev,
                              [q.id]: { selectedOptionId: opt.id },
                            }))
                          }
                          className="h-4 w-4 text-blue-700"
                        />
                        <span>{opt.text}</span>
                      </label>
                    ))}
                  </div>
                ) : (
                  <div className="space-y-2">
                    {q.rubricSummary && (
                      <div className="rounded-lg bg-slate-50 p-3 text-xs text-slate-700">
                        <p className="font-semibold">Grading Rubric:</p>
                        <ul className="mt-1 list-disc pl-4">
                          {q.rubricSummary.map((c) => (
                            <li key={c.id}>
                              {c.label} ({c.maxPoints} pts)
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                    <textarea
                      aria-label={`Answer for ${q.conceptName}`}
                      rows={4}
                      value={answers[q.id]?.textAnswer ?? ''}
                      onChange={(e) =>
                        setAnswers((prev) => ({
                          ...prev,
                          [q.id]: { textAnswer: e.target.value },
                        }))
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white p-3 text-sm text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                      placeholder="Write your explanation..."
                    />
                  </div>
                )}
              </CardContent>
            </Card>
          ))}

          <div className="flex justify-end">
            <Button type="submit" disabled={loading}>
              Submit Diagnostic Attempt
            </Button>
          </div>
        </form>
      )}

      {attempt && (
        <Card>
          <CardHeader>
            <CardTitle>
              Diagnostic Results: {attempt.totalScore}/{attempt.maxScore} ({attempt.percentage}%)
            </CardTitle>
            <CardDescription>Concept-level strengths, gaps, and scoring evidence</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-3">
              {attempt.conceptBreakdown.map((c) => (
                <div key={c.conceptId} className="rounded-lg border border-slate-200 p-3 text-sm">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-slate-900">{c.conceptName}</span>
                    <Badge
                      tone={
                        c.level === 'strength'
                          ? 'success'
                          : c.level === 'developing'
                            ? 'warning'
                            : 'neutral'
                      }
                    >
                      {c.level}
                    </Badge>
                  </div>
                  <p className="mt-1 text-xs text-slate-600">
                    Score: {c.score}/{c.maxScore}
                  </p>
                </div>
              ))}
            </div>
            <div className="space-y-2">
              {attempt.evaluations.map((ev) => (
                <div
                  key={ev.questionId}
                  className="rounded-lg bg-slate-50 p-3 text-xs text-slate-700"
                >
                  <p className="font-semibold text-slate-900">
                    {ev.conceptName} ({ev.difficulty}) &mdash; {ev.score}/{ev.maxScore} [
                    {ev.reviewer}]
                  </p>
                  <p className="mt-1">{ev.evidence}</p>
                  <p className="mt-1 text-slate-600">{ev.feedback}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </PageSection>
  );
}
