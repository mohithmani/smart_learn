import type { LessonSession } from '@focusly/shared';
import { useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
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
  Input,
} from '../../components/ui/index.js';
import { ApiError, apiRequest } from '../../lib/apiClient.js';
import { useAuthStore } from '../../lib/authStore.js';
import { PostLessonAssessmentPanel } from './PostLessonAssessmentPanel.js';
import { WhiteboardCanvas } from './WhiteboardCanvas.js';

export function LessonWorkspacePage() {
  const { lessonId = 'les-ts-1' } = useParams();
  const { accessToken, user } = useAuthStore();
  const [session, setSession] = useState<LessonSession | null>(null);
  const [note, setNote] = useState('');
  const [snapshotLabel, setSnapshotLabel] = useState('Lesson Snapshot');
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleStartLesson() {
    setError(null);
    setNotice(null);
    if (!accessToken) {
      setError('Please sign in to start a lesson session.');
      return;
    }
    try {
      const res = await apiRequest<{ session: LessonSession }>(`/lessons/${lessonId}/sessions`, {
        method: 'POST',
        accessToken,
        body: JSON.stringify({ courseId: 'course-ts-fullstack' }),
      });
      setSession(res.session);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to start lesson');
    }
  }

  async function handleAddAnnotation(e: FormEvent) {
    e.preventDefault();
    if (!session || !accessToken || !note.trim()) return;
    setError(null);
    try {
      const res = await apiRequest<{ session: LessonSession }>(`/lessons/sessions/${session.id}`, {
        method: 'PATCH',
        accessToken,
        body: JSON.stringify({ note }),
      });
      setSession(res.session);
      setNote('');
      setNotice('Annotation saved.');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to save annotation');
    }
  }

  async function handleCompleteCheckpoint(checkpointId: string) {
    if (!session || !accessToken) return;
    try {
      const res = await apiRequest<{ session: LessonSession }>(`/lessons/sessions/${session.id}`, {
        method: 'PATCH',
        accessToken,
        body: JSON.stringify({ checkpointId }),
      });
      setSession(res.session);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to update checkpoint');
    }
  }

  async function handleSaveSnapshot() {
    if (!session || !accessToken) return;
    try {
      const res = await apiRequest<{ session: LessonSession }>(
        `/lessons/sessions/${session.id}/whiteboard`,
        {
          method: 'POST',
          accessToken,
          body: JSON.stringify({
            scene: session.whiteboard,
            snapshotLabel,
          }),
        },
      );
      setSession(res.session);
      setNotice('Whiteboard snapshot saved.');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to save snapshot');
    }
  }

  async function handleCompleteLesson() {
    if (!session || !accessToken) return;
    setError(null);
    try {
      const res = await apiRequest<{ session: LessonSession }>(
        `/lessons/sessions/${session.id}/complete`,
        {
          method: 'POST',
          accessToken,
        },
      );
      setSession(res.session);
      setNotice('Lesson completed! You can now start your 30-question post-lesson assessment.');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to complete lesson');
    }
  }

  return (
    <PageSection
      title="AI Lesson Workspace & Whiteboard"
      description="Structured lesson flow (objectives, explanation, examples, checkpoints, recap) with safe SVG whiteboard."
      stageTag="Step 13"
    >
      {!user && (
        <Alert tone="warning" title="Sign in required">
          <Link to="/login" className="font-semibold underline">
            Sign in
          </Link>{' '}
          to start and save your lesson session.
        </Alert>
      )}

      {notice && <Alert tone="success">{notice}</Alert>}
      {error && <Alert tone="error">{error}</Alert>}

      {!session ? (
        <Card>
          <CardHeader>
            <CardTitle>Lesson: {lessonId}</CardTitle>
            <CardDescription>Launch your interactive lesson session and whiteboard</CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={handleStartLesson}>Start Lesson Session</Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <CardTitle>{session.title}</CardTitle>
                <Badge tone={session.status === 'completed' ? 'success' : 'brand'}>
                  {session.status}
                </Badge>
              </div>
              <CardDescription>Objectives &amp; Core Explanation</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 text-sm text-slate-800">
              <ul className="list-disc space-y-1 pl-5">
                {session.objectives.map((obj) => (
                  <li key={obj}>{obj}</li>
                ))}
              </ul>
              <p className="rounded-lg bg-slate-50 p-3 text-slate-700">{session.explanation}</p>
              {session.examples.map((ex) => (
                <div key={ex.title} className="rounded-lg border border-slate-200 p-3">
                  <p className="text-xs font-semibold text-slate-900">{ex.title}</p>
                  <pre className="mt-1 overflow-x-auto text-xs text-blue-800">{ex.snippet}</pre>
                </div>
              ))}
            </CardContent>
          </Card>

          <WhiteboardCanvas scene={session.whiteboard} />

          <Card>
            <CardHeader>
              <CardTitle>Whiteboard Snapshots &amp; Learner Annotations</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-wrap items-end gap-3">
                <div className="flex-1 min-w-[200px]">
                  <Input
                    label="Snapshot Label"
                    value={snapshotLabel}
                    onChange={(e) => setSnapshotLabel(e.target.value)}
                  />
                </div>
                <Button variant="outline" onClick={handleSaveSnapshot}>
                  Save Whiteboard Snapshot ({session.snapshots.length})
                </Button>
              </div>

              <form onSubmit={handleAddAnnotation} className="flex flex-wrap items-end gap-3">
                <div className="flex-1 min-w-[200px]">
                  <Input
                    label="Add Lesson Note"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Capture a key takeaway..."
                  />
                </div>
                <Button type="submit">Save Note</Button>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Checkpoints &amp; Recap</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              {session.checkpoints.map((cp) => (
                <div
                  key={cp.id}
                  className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 p-3"
                >
                  <span className="text-slate-800">{cp.prompt}</span>
                  <Button
                    size="sm"
                    variant={cp.completed ? 'secondary' : 'outline'}
                    disabled={cp.completed}
                    onClick={() => handleCompleteCheckpoint(cp.id)}
                  >
                    {cp.completed ? 'Completed' : 'Complete'}
                  </Button>
                </div>
              ))}
              <p className="rounded-2xl bg-[#F7EFE0] p-3 text-xs text-[#3B2214]">
                <strong>Recap:</strong> {session.recap}
              </p>
              {session.status !== 'completed' && (
                <div className="pt-2">
                  <Button onClick={handleCompleteLesson}>Complete Lesson</Button>
                </div>
              )}
            </CardContent>
          </Card>

          {session.status === 'completed' && (
            <PostLessonAssessmentPanel
              sessionId={session.id}
              lessonTitle={session.title}
              conceptsCovered={
                session.concepts && session.concepts.length > 0
                  ? session.concepts
                  : session.objectives
              }
              recap={session.recap}
            />
          )}
        </div>
      )}
    </PageSection>
  );
}
