import type {
  LearningTodoTask,
  PublicRemedialQuestion,
  RemedialReassessmentComparison,
  RemedialTeachingStep,
  StudentAdaptiveProfile,
} from '@focusly/shared';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Educational3DVisualizer } from '../../components/three/Educational3DVisualizer.js';
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
} from '../../components/ui/index.js';
import { ApiError, apiRequest } from '../../lib/apiClient.js';
import { useAuthStore } from '../../lib/authStore.js';
import { usePreferencesStore } from '../../lib/preferencesStore.js';

interface RemedialSummaryResponse {
  todos: LearningTodoTask[];
  profile: StudentAdaptiveProfile;
}

export function RemedialLearningPanel() {
  const { accessToken, user } = useAuthStore();
  const lowBandwidthMode = usePreferencesStore((s) => s.lowBandwidthMode);
  const queryClient = useQueryClient();

  const [activeTaskId, setActiveTaskId] = useState<string | null>(null);
  const [teachingStep, setTeachingStep] = useState<RemedialTeachingStep | null>(null);
  const [studentReply, setStudentReply] = useState('');
  const [reassessQuestions, setReassessQuestions] = useState<PublicRemedialQuestion[] | null>(null);
  const [reassessAnswers, setReassessAnswers] = useState<
    Record<string, { selectedOptionId?: string; textAnswer?: string }>
  >({});
  const [comparison, setComparison] = useState<RemedialReassessmentComparison | null>(null);
  const [prefDraft, setPrefDraft] = useState('');
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const remedialQuery = useQuery({
    queryKey: ['remedial-todos', user?.id],
    queryFn: () => apiRequest<RemedialSummaryResponse>('/remedial/todos/me', { accessToken }),
    enabled: Boolean(user && accessToken),
  });

  if (!user || !accessToken) return null;

  async function handleStartTeaching(taskId: string, reply?: string) {
    setError(null);
    setNotice(null);
    setComparison(null);
    setReassessQuestions(null);
    setLoading(true);
    try {
      const res = await apiRequest<{ task: LearningTodoTask; step: RemedialTeachingStep }>(
        `/remedial/todos/${taskId}/teach`,
        {
          method: 'POST',
          accessToken,
          body: JSON.stringify(reply ? { studentResponse: reply } : {}),
        },
      );
      setActiveTaskId(taskId);
      setTeachingStep(res.step);
      setStudentReply('');
      await queryClient.invalidateQueries({ queryKey: ['remedial-todos'] });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to start adaptive revision.');
    } finally {
      setLoading(false);
    }
  }

  async function handleStartReassessment(taskId: string) {
    setError(null);
    setComparison(null);
    setLoading(true);
    try {
      const res = await apiRequest<{
        task: LearningTodoTask;
        questions: PublicRemedialQuestion[];
      }>(`/remedial/todos/${taskId}/reassess/start`, {
        method: 'POST',
        accessToken,
      });
      setActiveTaskId(taskId);
      setReassessQuestions(res.questions);
      setReassessAnswers({});
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to generate reassessment.');
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmitReassessment() {
    if (!activeTaskId || !reassessQuestions) return;
    setError(null);
    setLoading(true);
    try {
      const payload = {
        timeSpentSeconds: 30,
        answers: reassessQuestions.map((q) => ({
          questionId: q.id,
          ...(reassessAnswers[q.id]?.selectedOptionId
            ? { selectedOptionId: reassessAnswers[q.id]?.selectedOptionId }
            : {}),
          ...(reassessAnswers[q.id]?.textAnswer
            ? { textAnswer: reassessAnswers[q.id]?.textAnswer }
            : {}),
        })),
      };
      const res = await apiRequest<RemedialReassessmentComparison>(
        `/remedial/todos/${activeTaskId}/reassess/submit`,
        {
          method: 'POST',
          accessToken,
          body: JSON.stringify(payload),
        },
      );
      setComparison(res);
      setReassessQuestions(null);
      await queryClient.invalidateQueries({ queryKey: ['remedial-todos'] });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to submit reassessment.');
    } finally {
      setLoading(false);
    }
  }

  async function handleSavePreference() {
    if (!prefDraft.trim()) return;
    setError(null);
    try {
      await apiRequest('/remedial/profile/preferences', {
        method: 'PATCH',
        accessToken,
        body: JSON.stringify({ workingLearningPreference: prefDraft }),
      });
      setNotice('Working learning preference updated.');
      setPrefDraft('');
      await queryClient.invalidateQueries({ queryKey: ['remedial-todos'] });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to update preference.');
    }
  }

  const todos = remedialQuery.data?.todos ?? [];
  const profile = remedialQuery.data?.profile;

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle>Personalised Learning To-Do &amp; Gap Remediation</CardTitle>
              <CardDescription>
                Automatically generated from your post-lesson assessments with adaptive Gemma 3 4B
                teaching.
              </CardDescription>
            </div>
            <Badge tone="brand">{todos.length} Task(s)</Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-4 text-xs">
          {notice && <Alert tone="success">{notice}</Alert>}
          {error && <Alert tone="error">{error}</Alert>}

          {todos.length === 0 ? (
            <p className="text-[#7A5843]">
              No weak-topic revision tasks right now. Complete a lesson assessment to generate
              personalised tasks for any concepts needing practice.
            </p>
          ) : (
            <div className="space-y-3">
              {todos.map((task) => (
                <div
                  key={task.id}
                  className="rounded-2xl border border-[#E2D2B7] bg-[#FAF4E6] p-4 space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-bold text-[#3B2214]">{task.title}</span>
                    <div className="flex flex-wrap gap-1.5">
                      <Badge
                        tone={
                          task.priority === 'high'
                            ? 'warning'
                            : task.priority === 'medium'
                              ? 'brand'
                              : 'neutral'
                        }
                      >
                        {task.priority} priority
                      </Badge>
                      <Badge tone={task.status === 'completed' ? 'success' : 'neutral'}>
                        {task.status}
                      </Badge>
                    </div>
                  </div>
                  <p className="text-[#5C3A27]">
                    <strong>Topic:</strong> {task.topicName} ({task.currentUnderstandingLevel})
                  </p>
                  <p className="text-[#7A5843]">
                    <strong>Reason:</strong> {task.reason}
                  </p>
                  <p className="text-[#7A5843]">
                    <strong>Approach:</strong> {task.recommendedTeachingApproach}
                  </p>
                  {task.status !== 'completed' && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      <Button
                        size="sm"
                        disabled={loading}
                        onClick={() => handleStartTeaching(task.id)}
                      >
                        {task.status === 'in_progress' ? 'Continue Revision' : 'Start Revision'}
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={loading}
                        onClick={() => handleStartReassessment(task.id)}
                      >
                        Take Remedial Reassessment
                      </Button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {teachingStep && (
            <div className="rounded-2xl border border-[#DF945D] bg-white p-4 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-bold text-[#3B2214]">
                  Adaptive Lesson — {teachingStep.topicName} (Step {teachingStep.stepNumber})
                </p>
                <div className="flex flex-wrap gap-1.5">
                  <Link
                    to="/lesson-workspace"
                    className="tactile-pill-neutral rounded-full px-3 py-1 text-xs font-semibold"
                  >
                    Open Whiteboard
                  </Link>
                  <Link
                    to="/multimodal"
                    className="tactile-pill-neutral rounded-full px-3 py-1 text-xs font-semibold"
                  >
                    Voice Practice
                  </Link>
                </div>
              </div>

              <p>{teachingStep.explanation}</p>
              <p>
                <strong>Real-World Analogy:</strong> {teachingStep.realWorldAnalogy}
              </p>
              <p>
                <strong>Practical Example:</strong> {teachingStep.practicalExample}
              </p>

              {teachingStep.sceneInstruction && (
                <Educational3DVisualizer
                  scene={teachingStep.sceneInstruction}
                  lowBandwidthMode={lowBandwidthMode}
                />
              )}

              {teachingStep.videos && teachingStep.videos.length > 0 ? (
                <div className="space-y-2">
                  <p className="text-xs font-bold text-[#3B2214]">
                    Recommended Supporting YouTube Videos (Top {teachingStep.videos.length})
                  </p>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {teachingStep.videos.map((vid) => (
                      <div
                        key={vid.videoId}
                        className="flex flex-col justify-between gap-2 rounded-2xl border border-[#E2D2B7] bg-[#FAF4E6] p-3"
                      >
                        <img
                          src={vid.thumbnailUrl}
                          alt={vid.title}
                          className="aspect-video w-full rounded-xl object-cover"
                        />
                        <div className="space-y-1">
                          <p className="font-bold text-[#3B2214]">{vid.title}</p>
                          <p className="text-[#7A5843]">
                            {vid.channelTitle} &middot; {vid.durationLabel}
                          </p>
                          <p className="text-[#5C3A27]">{vid.recommendationReason}</p>
                        </div>
                        <a
                          href={vid.watchUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="tactile-pill-mint inline-flex items-center justify-center rounded-full px-3 py-1.5 text-xs font-semibold"
                        >
                          Watch Supporting Video
                        </a>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                teachingStep.videoFallbackMessage && (
                  <Alert tone="info" title="Supporting Video Unavailable">
                    {teachingStep.videoFallbackMessage}
                  </Alert>
                )
              )}

              <p className="font-semibold text-[#5C3A27]">
                Check Question: {teachingStep.checkQuestion}
              </p>
              <div className="flex flex-wrap gap-2">
                <input
                  value={studentReply}
                  onChange={(e) => setStudentReply(e.target.value)}
                  placeholder="Ask a question or type your response to adapt the next explanation..."
                  className="tactile-input flex-1 rounded-2xl px-3 py-2 text-xs text-[#3B2214]"
                />
                <Button
                  size="sm"
                  disabled={loading || !studentReply.trim()}
                  onClick={() => handleStartTeaching(teachingStep.taskId, studentReply)}
                >
                  Adapt Next Step
                </Button>
              </div>
            </div>
          )}

          {reassessQuestions && (
            <div className="rounded-2xl border border-[#DF945D] bg-white p-4 space-y-3">
              <p className="text-sm font-bold text-[#3B2214]">Remedial Reassessment</p>
              {reassessQuestions.map((q) => (
                <div key={q.id} className="space-y-1.5 border-b border-[#EFE3CE] pb-3">
                  <p className="font-semibold text-[#3B2214]">{q.prompt}</p>
                  {q.type === 'mcq' && q.options ? (
                    <div className="space-y-1">
                      {q.options.map((opt) => (
                        <label key={opt.id} className="flex items-center gap-2">
                          <input
                            type="radio"
                            name={q.id}
                            checked={reassessAnswers[q.id]?.selectedOptionId === opt.id}
                            onChange={() =>
                              setReassessAnswers((prev) => ({
                                ...prev,
                                [q.id]: { selectedOptionId: opt.id },
                              }))
                            }
                          />
                          <span>{opt.text}</span>
                        </label>
                      ))}
                    </div>
                  ) : (
                    <textarea
                      rows={2}
                      value={reassessAnswers[q.id]?.textAnswer ?? ''}
                      onChange={(e) =>
                        setReassessAnswers((prev) => ({
                          ...prev,
                          [q.id]: { textAnswer: e.target.value },
                        }))
                      }
                      className="tactile-input w-full rounded-2xl p-2 text-xs"
                    />
                  )}
                </div>
              ))}
              <Button size="sm" disabled={loading} onClick={handleSubmitReassessment}>
                Submit Reassessment
              </Button>
            </div>
          )}

          {comparison && (
            <Alert tone={comparison.understandingSufficient ? 'success' : 'warning'}>
              <p className="font-semibold">{comparison.feedbackSummary}</p>
              <p className="mt-1">{comparison.nextStepRecommendation}</p>
            </Alert>
          )}

          {profile && (
            <div className="rounded-2xl border border-[#E2D2B7] bg-[#FAF4E6] p-4 space-y-2">
              <p className="font-bold text-[#3B2214]">Student Adaptive Learning Profile</p>
              <p>
                <strong>Mastered:</strong>{' '}
                {profile.conceptsMastered.length > 0
                  ? profile.conceptsMastered.join(', ')
                  : 'None yet'}
              </p>
              <p>
                <strong>Needs Revision:</strong>{' '}
                {profile.conceptsRequiringRevision.length > 0
                  ? profile.conceptsRequiringRevision.join(', ')
                  : 'None'}
              </p>
              <p>
                <strong>Score Trend:</strong> {profile.previousScores.join('% -> ')}
                {profile.previousScores.length > 0 ? '%' : 'No scores yet'} (Delta:{' '}
                {profile.performanceImprovementDelta >= 0 ? '+' : ''}
                {profile.performanceImprovementDelta}%)
              </p>
              <p>
                <strong>Working Preference:</strong> {profile.workingLearningPreference}{' '}
                <span className="text-[#7A5843]">({profile.preferenceNote})</span>
              </p>
              <div className="flex flex-wrap items-end gap-2 pt-1">
                <div className="min-w-[220px] flex-1">
                  <Input
                    label="Update Working Learning Preference"
                    value={prefDraft}
                    onChange={(e) => setPrefDraft(e.target.value)}
                    placeholder="e.g. code-first examples with short quizzes"
                  />
                </div>
                <Button size="sm" variant="outline" onClick={handleSavePreference}>
                  Save Preference
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
