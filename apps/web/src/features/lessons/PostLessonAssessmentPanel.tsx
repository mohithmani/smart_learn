import type {
  PostLessonAnswerInput,
  PostLessonDifficulty,
  PublicPostLessonAssessmentRecord,
} from '@focusly/shared';
import { useRef, useState } from 'react';
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../../components/ui/index.js';
import { ApiError, apiRequest } from '../../lib/apiClient.js';
import { useAuthStore } from '../../lib/authStore.js';

interface PostLessonAssessmentPanelProps {
  sessionId: string;
  lessonTitle: string;
  conceptsCovered: string[];
  recap: string;
}

const DIFFICULTY_TABS: Array<{ id: PostLessonDifficulty; label: string }> = [
  { id: 'easy', label: 'Easy (10)' },
  { id: 'medium', label: 'Medium (10)' },
  { id: 'hard', label: 'Hard (10)' },
];

export function PostLessonAssessmentPanel({
  sessionId,
  lessonTitle,
  conceptsCovered,
  recap,
}: PostLessonAssessmentPanelProps) {
  const { accessToken } = useAuthStore();
  const [assessment, setAssessment] = useState<PublicPostLessonAssessmentRecord | null>(null);
  const [activeDifficulty, setActiveDifficulty] = useState<PostLessonDifficulty>('easy');
  const [answers, setAnswers] = useState<
    Record<string, { selectedOptionId?: string; textAnswer?: string }>
  >({});
  const [timeByQuestion, setTimeByQuestion] = useState<Record<string, number>>({});
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const startedAtRef = useRef<number>(Date.now());
  const lastTouchRef = useRef<number>(Date.now());

  function recordQuestionTime(questionId: string) {
    const now = Date.now();
    const deltaSeconds = Math.max(1, Math.round((now - lastTouchRef.current) / 1000));
    lastTouchRef.current = now;
    setTimeByQuestion((prev) => ({
      ...prev,
      [questionId]: (prev[questionId] ?? 0) + Math.min(deltaSeconds, 300),
    }));
  }

  async function handleStartAssessment() {
    if (!accessToken) return;
    setError(null);
    setLoading(true);
    try {
      const res = await apiRequest<{ assessment: PublicPostLessonAssessmentRecord }>(
        `/assessments/post-lesson/from-session/${sessionId}`,
        { method: 'POST', accessToken },
      );
      setAssessment(res.assessment);
      startedAtRef.current = Date.now();
      lastTouchRef.current = Date.now();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to generate assessment.');
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmitAssessment() {
    if (!assessment || !accessToken) return;
    setError(null);
    setLoading(true);
    const totalTimeSeconds = Math.max(1, Math.round((Date.now() - startedAtRef.current) / 1000));
    const payloadAnswers: PostLessonAnswerInput[] = assessment.questions.map((q) => ({
      questionId: q.id,
      ...(answers[q.id]?.selectedOptionId
        ? { selectedOptionId: answers[q.id]?.selectedOptionId }
        : {}),
      ...(answers[q.id]?.textAnswer ? { textAnswer: answers[q.id]?.textAnswer } : {}),
      timeSpentSeconds: timeByQuestion[q.id] ?? 10,
    }));

    try {
      const res = await apiRequest<{ assessment: PublicPostLessonAssessmentRecord }>(
        `/assessments/post-lesson/${assessment.id}/submit`,
        {
          method: 'POST',
          accessToken,
          body: JSON.stringify({
            totalTimeSeconds,
            answers: payloadAnswers,
          }),
        },
      );
      setAssessment(res.assessment);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to evaluate assessment.');
    } finally {
      setLoading(false);
    }
  }

  const levelQuestions = (assessment?.questions ?? []).filter(
    (q) => q.difficulty === activeDifficulty,
  );

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <CardTitle>Lesson Completion Summary — {lessonTitle}</CardTitle>
              <CardDescription>{recap}</CardDescription>
            </div>
            <Badge tone="success">Lesson Completed</Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-[#7A5843]">
              Concepts Covered
            </p>
            <div className="flex flex-wrap gap-1.5">
              {conceptsCovered.map((concept) => (
                <Badge key={concept} tone="brand">
                  {concept}
                </Badge>
              ))}
            </div>
          </div>

          {error && <Alert tone="error">{error}</Alert>}

          {!assessment && (
            <Button disabled={loading} onClick={handleStartAssessment}>
              {loading ? 'Generating 30-Question Assessment...' : 'Start Assessment'}
            </Button>
          )}
        </CardContent>
      </Card>

      {assessment && assessment.status === 'ready' && (
        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle>Post-Lesson Assessment (30 Questions)</CardTitle>
                <CardDescription>
                  10 Easy, 10 Medium, and 10 Hard questions generated from your completed lesson.
                </CardDescription>
              </div>
              <div className="flex flex-wrap gap-2">
                {DIFFICULTY_TABS.map((tab) => (
                  <Button
                    key={tab.id}
                    size="sm"
                    variant={activeDifficulty === tab.id ? 'primary' : 'outline'}
                    onClick={() => setActiveDifficulty(tab.id)}
                  >
                    {tab.label}
                  </Button>
                ))}
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {levelQuestions.map((q, idx) => (
              <div
                key={q.id}
                className="space-y-2 rounded-2xl border border-[#E2D2B7] bg-[#FAF4E6] p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Badge tone="neutral">{q.conceptName}</Badge>
                  <Badge tone="brand">
                    {q.difficulty.toUpperCase()} #{idx + 1}
                  </Badge>
                </div>
                <p className="text-sm font-semibold text-[#3B2214]">{q.prompt}</p>

                {q.type === 'mcq' && q.options ? (
                  <div className="space-y-1.5">
                    {q.options.map((opt) => (
                      <label
                        key={opt.id}
                        className="flex cursor-pointer items-center gap-2 rounded-xl border border-[#E2D2B7] bg-white px-3 py-2 text-xs"
                      >
                        <input
                          type="radio"
                          name={q.id}
                          checked={answers[q.id]?.selectedOptionId === opt.id}
                          onChange={() => {
                            recordQuestionTime(q.id);
                            setAnswers((prev) => ({
                              ...prev,
                              [q.id]: { selectedOptionId: opt.id },
                            }));
                          }}
                        />
                        <span>{opt.text}</span>
                      </label>
                    ))}
                  </div>
                ) : (
                  <textarea
                    rows={q.type === 'fill_blank' ? 1 : 3}
                    value={answers[q.id]?.textAnswer ?? ''}
                    onChange={(e) => {
                      recordQuestionTime(q.id);
                      setAnswers((prev) => ({
                        ...prev,
                        [q.id]: { textAnswer: e.target.value },
                      }));
                    }}
                    placeholder="Enter your answer..."
                    className="tactile-input w-full rounded-2xl p-2.5 text-sm text-[#3B2214]"
                  />
                )}
              </div>
            ))}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
              <div className="flex gap-2">
                {activeDifficulty === 'easy' && (
                  <Button variant="outline" onClick={() => setActiveDifficulty('medium')}>
                    Next: Medium (10)
                  </Button>
                )}
                {activeDifficulty === 'medium' && (
                  <Button variant="outline" onClick={() => setActiveDifficulty('hard')}>
                    Next: Hard (10)
                  </Button>
                )}
              </div>
              <Button disabled={loading} onClick={handleSubmitAssessment}>
                {loading ? 'Evaluating with Gemma 3 4B...' : 'Submit All 30 Answers'}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {assessment && assessment.status === 'submitted' && assessment.scores && (
        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle>Assessment Results &amp; Concept Performance</CardTitle>
              <Badge tone="success">
                {assessment.scores.totalScore} / {assessment.scores.maxScore} (
                {assessment.scores.percentage}%)
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-2xl border border-[#E2D2B7] p-3">
                <p className="text-xs text-[#7A5843]">Easy</p>
                <p className="text-xl font-bold">{assessment.scores.easyScore} / 10</p>
              </div>
              <div className="rounded-2xl border border-[#E2D2B7] p-3">
                <p className="text-xs text-[#7A5843]">Medium</p>
                <p className="text-xl font-bold">{assessment.scores.mediumScore} / 10</p>
              </div>
              <div className="rounded-2xl border border-[#E2D2B7] p-3">
                <p className="text-xs text-[#7A5843]">Hard</p>
                <p className="text-xl font-bold">{assessment.scores.hardScore} / 10</p>
              </div>
            </div>

            {assessment.timeAnalysis && <Alert tone="info">{assessment.timeAnalysis}</Alert>}

            {assessment.conceptPerformance && (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#E2D2B7] text-[#7A5843]">
                      <th className="py-2 pr-4">Concept</th>
                      <th className="py-2 pr-4">Understanding</th>
                      <th className="py-2 pr-4">Score</th>
                      <th className="py-2">Avg Time</th>
                    </tr>
                  </thead>
                  <tbody>
                    {assessment.conceptPerformance.map((cp) => (
                      <tr key={cp.concept} className="border-b border-[#EFE3CE]">
                        <td className="py-2 pr-4 font-semibold">{cp.concept}</td>
                        <td className="py-2 pr-4">
                          <Badge
                            tone={
                              cp.result === 'Mastered' || cp.result === 'Good Understanding'
                                ? 'success'
                                : cp.result === 'Needs More Practice'
                                  ? 'warning'
                                  : 'neutral'
                            }
                          >
                            {cp.result}
                          </Badge>
                        </td>
                        <td className="py-2 pr-4">{cp.scorePercentage}%</td>
                        <td className="py-2">{cp.averageTimeSeconds}s</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
