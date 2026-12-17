import {
  SUBMISSION_MODES,
  type ProgressSummary,
  type ProjectDefinition,
  type SubmissionMode,
  type SubmissionRecord,
} from '@focusly/shared';
import { useQuery, useQueryClient } from '@tanstack/react-query';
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

export function ProjectsProgressPage() {
  const { accessToken, user } = useAuthStore();
  const queryClient = useQueryClient();

  const [projectId, setProjectId] = useState('proj-zod-api');
  const [mode, setMode] = useState<SubmissionMode>('practical_project');
  const [content, setContent] = useState('');
  const [latest, setLatest] = useState<SubmissionRecord | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const projectsQuery = useQuery({
    queryKey: ['submissions', 'projects', user?.id],
    queryFn: () =>
      apiRequest<{ projects: ProjectDefinition[] }>('/submissions/projects', { accessToken }),
    enabled: Boolean(user && accessToken),
  });

  const progressQuery = useQuery({
    queryKey: ['progress', 'me', user?.id],
    queryFn: () => apiRequest<{ progress: ProgressSummary }>('/progress/me', { accessToken }),
    enabled: Boolean(user && accessToken),
  });

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    if (!accessToken) {
      setError('Please sign in to submit practical work.');
      return;
    }
    try {
      const res = await apiRequest<{ submission: SubmissionRecord }>('/submissions', {
        method: 'POST',
        accessToken,
        body: JSON.stringify({ projectId, mode, content }),
      });
      setLatest(res.submission);
      setNotice('Submission evaluated and concept mastery updated.');
      await queryClient.invalidateQueries({ queryKey: ['progress', 'me'] });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to submit work');
    }
  }

  async function handleAppeal(submissionId: string) {
    if (!accessToken) return;
    setError(null);
    try {
      const res = await apiRequest<{ submission: SubmissionRecord }>(
        `/submissions/${submissionId}/appeal`,
        {
          method: 'POST',
          accessToken,
          body: JSON.stringify({ reason: 'Requesting instructor review of my solution.' }),
        },
      );
      setLatest(res.submission);
      setNotice('Appeal submitted for instructor review.');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to appeal submission');
    }
  }

  const projects = projectsQuery.data?.projects ?? [];
  const progress = progressQuery.data?.progress;

  return (
    <PageSection
      title="Projects, Practice & Adaptive Feedback"
      description="Submit coding tasks, practical scenarios, and spaced practice with transparent rubrics and appeal support."
      stageTag="Step 16 (Release 2)"
    >
      {!user && (
        <Alert tone="warning" title="Sign in required">
          <Link to="/login" className="font-semibold underline">
            Sign in
          </Link>{' '}
          to submit projects and view adaptive spaced-practice recommendations.
        </Alert>
      )}

      {notice && <Alert tone="success">{notice}</Alert>}
      {error && <Alert tone="error">{error}</Alert>}

      {progress && (
        <div className="grid gap-4 sm:grid-cols-3">
          <Card>
            <CardHeader>
              <CardTitle>Average Mastery</CardTitle>
            </CardHeader>
            <CardContent className="text-2xl font-bold text-[#15694B]">
              {progress.averageMastery}%
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Mastered Concepts</CardTitle>
            </CardHeader>
            <CardContent className="text-2xl font-bold text-teal-700">
              {progress.masteredConcepts} / {progress.totalTrackedConcepts}
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Spaced Practice Due</CardTitle>
            </CardHeader>
            <CardContent className="text-2xl font-bold text-slate-900">
              {progress.spacedPracticeDue.length}
            </CardContent>
          </Card>
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Submit Practical Work</CardTitle>
          <CardDescription>
            Evaluated against deterministic criteria &amp; explicit rubrics before updating mastery
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Select
                label="Project / Task"
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
                options={
                  projects.length > 0
                    ? projects.map((p) => ({ value: p.id, label: p.title }))
                    : [{ value: 'proj-zod-api', label: 'Design a Zod-Validated API Endpoint' }]
                }
              />
              <Select
                label="Assessment Mode"
                value={mode}
                onChange={(e) => setMode(e.target.value as SubmissionMode)}
                options={SUBMISSION_MODES.map((m) => ({
                  value: m,
                  label: m.replace(/_/g, ' '),
                }))}
              />
            </div>
            <div className="space-y-1.5">
              <label
                htmlFor="submission-content"
                className="block text-sm font-medium text-slate-900"
              >
                Your Solution / Response
              </label>
              <textarea
                id="submission-content"
                rows={5}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Write your code pattern, scenario response, or project summary..."
                className="tactile-input w-full rounded-2xl p-3 text-sm text-[#1E2422] focus-visible:border-[#86E3C0] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#AEEAD3]/60"
                required
              />
            </div>
            <div className="flex justify-end">
              <Button type="submit">Submit for Evaluation</Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {latest && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <CardTitle>
                Evaluation Result: {latest.score}/{latest.maxScore}
              </CardTitle>
              <Badge tone={latest.status === 'reviewed' ? 'success' : 'brand'}>
                {latest.status}
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-slate-800">
            <p>{latest.evidence}</p>
            <p className="rounded-lg bg-slate-50 p-3 text-xs text-slate-700">{latest.feedback}</p>
            {latest.status === 'evaluated' && (
              <Button variant="outline" size="sm" onClick={() => handleAppeal(latest.id)}>
                Appeal / Request Instructor Review
              </Button>
            )}
          </CardContent>
        </Card>
      )}
    </PageSection>
  );
}
