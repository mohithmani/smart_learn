import {
  TEACHING_SECTIONS,
  type AiRouterResponse,
  type CodingPerformanceSummary,
  type CourseProgressRecord,
  type CourseTopicProgressEntry,
  type GuidedCodeEvaluationResult,
  type GuidedCodingProblem,
  type GuidedLearningSessionRecord,
  type GuidedTopicAssessment,
  type LearnerMemorySnapshot,
  type LearningPathStatus,
  type TeachingSectionId,
  type VideoRecord,
} from '@focusly/shared';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Clock,
  Code2,
  Compass,
  Mic,
  MicOff,
  Pause,
  PenTool,
  Play,
  RotateCcw,
  Send,
  Sparkles,
  Square,
  Video,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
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
  FormattedAiText,
  Input,
  WhiteboardEmbed,
} from '../../components/ui/index.js';
import { ApiError, apiRequest } from '../../lib/apiClient.js';
import { useAuthStore } from '../../lib/authStore.js';
import { startVoiceRecognition } from '../../lib/voiceInput.js';

const SECTION_LABELS: Record<TeachingSectionId, { title: string; summary: string }> = {
  concept_overview: {
    title: '1. Concept Overview',
    summary: 'Core mental model, terminology, and why this concept matters in production systems.',
  },
  visual_examples: {
    title: '2. Visual & Real-World Examples',
    summary: 'Walkthrough of practical code patterns, architecture diagrams, and real-world usage.',
  },
  practice_check: {
    title: '3. Guided Practice Check',
    summary: 'Active recall check and coding edge-case verification before assessment.',
  },
  summary: {
    title: '4. Recap & Next Action',
    summary: 'Key takeaways, common mistakes to avoid, and readiness for topic assessment.',
  },
};

export function statusBadgeTone(
  status: LearningPathStatus,
): 'brand' | 'success' | 'warning' | 'neutral' {
  if (status === 'Mastered' || status === 'Completed') return 'success';
  if (status === 'Revision Required' || status === 'Assessment Pending') return 'warning';
  if (status === 'In Progress' || status === 'Teaching Completed' || status === 'Scheduled') {
    return 'brand';
  }
  return 'neutral';
}

export function GuidedLearningPage() {
  const { courseId: routeCourseId } = useParams<{ courseId?: string }>();
  const { accessToken, user } = useAuthStore();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [session, setSession] = useState<GuidedLearningSessionRecord | null>(null);
  const [courseProgress, setCourseProgress] = useState<CourseProgressRecord | null>(null);
  const [starting, setStarting] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [paused, setPaused] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Part 2 AI Teaching, Voice, & Whiteboard state
  const [teachingResponse, setTeachingResponse] = useState<AiRouterResponse | null>(null);
  const [teachingLoading, setTeachingLoading] = useState(false);
  const [questionInput, setQuestionInput] = useState('');
  const [showWhiteboard, setShowWhiteboard] = useState(false);
  const [whiteboardPromptOverride, setWhiteboardPromptOverride] = useState<string | null>(null);
  const [isListening, setIsListening] = useState(false);
  const [voiceStatus, setVoiceStatus] = useState<string | null>(null);
  const [autoSpeak, setAutoSpeak] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);

  // Part 3 Topic Assessment, Adaptive Revision, & Coding Practice state
  const [activeAssessment, setActiveAssessment] = useState<GuidedTopicAssessment | null>(null);
  const [assessmentAnswers, setAssessmentAnswers] = useState<
    Record<string, { selectedOptionId?: string; textAnswer?: string }>
  >({});
  const [assessmentLoading, setAssessmentLoading] = useState(false);
  const [nextRecommendedTopic, setNextRecommendedTopic] = useState<CourseTopicProgressEntry | null>(
    null,
  );
  const [selectedProblemId, setSelectedProblemId] = useState<string | null>(null);
  const [codeDraft, setCodeDraft] = useState('');
  const [codeEvaluation, setCodeEvaluation] = useState<GuidedCodeEvaluationResult | null>(null);
  const [runningCode, setRunningCode] = useState(false);

  const sectionStartRef = useRef<number>(Date.now());
  const autoStartedRef = useRef<string | null>(null);
  const recognitionRef = useRef<{ stop: () => void } | null>(null);

  const memoryQuery = useQuery({
    queryKey: ['guided-learning', 'memory', user?.id],
    queryFn: () =>
      apiRequest<{ memory: LearnerMemorySnapshot }>('/guided-learning/memory', { accessToken }),
    enabled: Boolean(user && accessToken),
  });

  const activeSessionQuery = useQuery({
    queryKey: ['guided-learning', 'active-session', routeCourseId ?? 'any', user?.id],
    queryFn: () =>
      apiRequest<{ session: GuidedLearningSessionRecord | null }>(
        `/guided-learning/sessions/active${routeCourseId ? `?courseId=${encodeURIComponent(routeCourseId)}` : ''}`,
        { accessToken },
      ),
    enabled: Boolean(user && accessToken),
  });

  const relatedVideosQuery = useQuery({
    queryKey: ['guided-learning', 'videos', session?.topicTitle, user?.id],
    queryFn: () =>
      apiRequest<{ videos: VideoRecord[] }>(
        `/videos/search?q=${encodeURIComponent(session?.topicTitle ?? '')}`,
        { accessToken },
      ),
    enabled: Boolean(user && accessToken && session?.topicTitle),
  });

  const codingProblemsQuery = useQuery({
    queryKey: ['guided-learning', 'coding-problems', session?.id, user?.id],
    queryFn: () =>
      apiRequest<{ problems: GuidedCodingProblem[] }>(
        `/guided-learning/sessions/${session!.id}/coding-problems`,
        { accessToken },
      ),
    enabled: Boolean(user && accessToken && session?.id),
  });

  const codingProblems = codingProblemsQuery.data?.problems ?? [];
  const activeProblem =
    codingProblems.find((p) => p.id === selectedProblemId) ?? codingProblems[0] ?? null;

  useEffect(() => {
    if (activeProblem && !codeDraft) {
      setCodeDraft(activeProblem.starterCode);
    }
  }, [activeProblem, codeDraft]);

  useEffect(() => {
    if (activeSessionQuery.data?.session && !session) {
      setSession(activeSessionQuery.data.session);
      sectionStartRef.current = Date.now();
    }
  }, [activeSessionQuery.data?.session, session]);

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  function stopSpeaking() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  }

  function speakText(text: string) {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const clean = text
      .replace(/[#*_`>-]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    if (!clean) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(clean);
    utterance.lang = 'en-US';
    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    window.speechSynthesis.speak(utterance);
  }

  async function teachSection(targetSession: GuidedLearningSessionRecord, customQuestion?: string) {
    if (!accessToken) return;
    setError(null);
    setTeachingLoading(true);
    const sectionInfo = SECTION_LABELS[targetSession.currentTeachingSection];
    const memorySummary = memory
      ? `Weak concepts: ${memory.weakConcepts.join(', ') || 'none'}. Mastered: ${memory.masteredConcepts.join(', ') || 'none'}. Preference: ${memory.learnerProfile?.workingLearningPreference ?? 'clear step-by-step explanations with practical examples'}.`
      : '';

    const promptText = customQuestion?.trim()
      ? `In "${targetSession.topicTitle}" (${sectionInfo.title}), answer this learner question: ${customQuestion.trim()}. ${memorySummary}`
      : `Teach "${sectionInfo.title}" for the topic "${targetSession.topicTitle}" in ${targetSession.courseTitle}. Focus on: ${sectionInfo.summary}. ${memorySummary}`;

    try {
      const data = await apiRequest<AiRouterResponse>('/tutor/route', {
        method: 'POST',
        accessToken,
        body: JSON.stringify({
          topic: `${targetSession.courseTitle}: ${targetSession.topicTitle}`,
          taskType:
            targetSession.currentTeachingSection === 'visual_examples'
              ? 'basic_explanation'
              : targetSession.currentTeachingSection === 'practice_check'
                ? 'follow_up'
                : 'deep_explanation',
          difficulty: 'intermediate',
          question: promptText,
          courseId: targetSession.courseId,
          consentToAiProcessing: true,
          allowExternalCloud: true,
        }),
      });
      setTeachingResponse(data);
      if (customQuestion) setQuestionInput('');
      if (autoSpeak) {
        speakText(data.output.answer);
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to generate AI teaching content.');
    } finally {
      setTeachingLoading(false);
    }
  }

  async function handleStartOrResume(courseId: string, topicId?: string) {
    if (!accessToken) return;
    setError(null);
    setNotice(null);
    setPaused(false);
    setStarting(true);
    try {
      const res = await apiRequest<{
        session: GuidedLearningSessionRecord;
        courseProgress: CourseProgressRecord;
      }>('/guided-learning/start', {
        method: 'POST',
        accessToken,
        body: JSON.stringify({ courseId, ...(topicId ? { topicId } : {}) }),
      });
      setSession(res.session);
      setCourseProgress(res.courseProgress);
      sectionStartRef.current = Date.now();
      setNotice(
        `Guided Learning ready on "${res.session.topicTitle}" (${SECTION_LABELS[res.session.currentTeachingSection].title}).`,
      );
      await queryClient.invalidateQueries({ queryKey: ['guided-learning'] });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to start Guided Learning session.');
    } finally {
      setStarting(false);
    }
  }

  useEffect(() => {
    if (routeCourseId && user && accessToken && autoStartedRef.current !== routeCourseId) {
      autoStartedRef.current = routeCourseId;
      void handleStartOrResume(routeCourseId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [routeCourseId, user?.id, accessToken]);

  async function handleUpdateSession(patch: {
    currentTeachingSection?: TeachingSectionId;
    completedSection?: TeachingSectionId;
    status?: LearningPathStatus;
    revisionReason?: string;
  }) {
    if (!accessToken || !session) return;
    setError(null);
    setNotice(null);
    setUpdating(true);
    const elapsedSecondsDelta = Math.max(
      1,
      Math.min(3600, Math.round((Date.now() - sectionStartRef.current) / 1000)),
    );
    try {
      const res = await apiRequest<{
        session: GuidedLearningSessionRecord;
        courseProgress: CourseProgressRecord;
      }>(`/guided-learning/sessions/${session.id}`, {
        method: 'PATCH',
        accessToken,
        body: JSON.stringify({
          ...patch,
          elapsedSecondsDelta,
        }),
      });
      setSession(res.session);
      setCourseProgress(res.courseProgress);
      sectionStartRef.current = Date.now();
      setNotice(`Saved progress: ${res.session.topicTitle} is now ${res.session.status}.`);
      await queryClient.invalidateQueries({ queryKey: ['guided-learning'] });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to update session progress.');
    } finally {
      setUpdating(false);
    }
  }

  function handlePreviousSection() {
    if (!session) return;
    const idx = TEACHING_SECTIONS.indexOf(session.currentTeachingSection);
    if (idx > 0) {
      const prevSec = TEACHING_SECTIONS[idx - 1]!;
      void handleUpdateSession({ currentTeachingSection: prevSec });
    }
  }

  async function handlePauseSession() {
    if (!session) return;
    setPaused(true);
    stopSpeaking();
    await handleUpdateSession({});
    setNotice(
      `Session paused at "${SECTION_LABELS[session.currentTeachingSection].title}". Click Resume when ready.`,
    );
  }

  function handleResumeSession() {
    if (!session) return;
    setPaused(false);
    sectionStartRef.current = Date.now();
    setNotice(
      `Resumed "${session.topicTitle}" at ${SECTION_LABELS[session.currentTeachingSection].title}.`,
    );
  }

  function handleToggleVoiceInput() {
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      setVoiceStatus(null);
      return;
    }
    if (!session) return;
    stopSpeaking();
    recognitionRef.current = startVoiceRecognition({
      listeningPrompt: 'Listening... Ask a question about this section.',
      onInterim: (transcript) => setQuestionInput(transcript),
      onFinal: (transcript) => {
        setQuestionInput(transcript);
        void teachSection(session, transcript);
      },
      onStatus: setVoiceStatus,
      onListeningChange: setIsListening,
    });
  }

  function handleAskQuestionSubmit(e: FormEvent) {
    e.preventDefault();
    if (!session || !questionInput.trim()) return;
    void teachSection(session, questionInput);
  }

  async function handleGenerateAssessment() {
    if (!accessToken || !session) return;
    setError(null);
    setAssessmentLoading(true);
    try {
      const res = await apiRequest<{ assessment: GuidedTopicAssessment }>(
        `/guided-learning/sessions/${session.id}/assessment`,
        { method: 'POST', accessToken, body: JSON.stringify({}) },
      );
      setActiveAssessment(res.assessment);
      setAssessmentAnswers({});
      setNotice(
        `Generated Topic Assessment Attempt #${res.assessment.attemptNumber} for "${session.topicTitle}".`,
      );
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to generate topic assessment.');
    } finally {
      setAssessmentLoading(false);
    }
  }

  async function handleSubmitAssessment(e: FormEvent) {
    e.preventDefault();
    if (!accessToken || !activeAssessment) return;
    setError(null);
    setAssessmentLoading(true);
    try {
      const answers = activeAssessment.questions.map((q) => ({
        questionId: q.id,
        selectedOptionId: assessmentAnswers[q.id]?.selectedOptionId,
        textAnswer: assessmentAnswers[q.id]?.textAnswer,
      }));
      const res = await apiRequest<{
        assessment: GuidedTopicAssessment;
        courseProgress: CourseProgressRecord;
        session: GuidedLearningSessionRecord;
        nextTopic: CourseTopicProgressEntry | null;
      }>(`/guided-learning/assessments/${activeAssessment.id}/submit`, {
        method: 'POST',
        accessToken,
        body: JSON.stringify({ answers }),
      });
      setActiveAssessment(res.assessment);
      setCourseProgress(res.courseProgress);
      setSession(res.session);
      setNextRecommendedTopic(res.nextTopic);
      await queryClient.invalidateQueries({ queryKey: ['guided-learning'] });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to submit topic assessment.');
    } finally {
      setAssessmentLoading(false);
    }
  }

  async function handleRunCode() {
    if (!accessToken || !session || !activeProblem || !codeDraft.trim()) return;
    setError(null);
    setRunningCode(true);
    try {
      const res = await apiRequest<{
        evaluation: GuidedCodeEvaluationResult;
        codingPerformance: CodingPerformanceSummary;
      }>(`/guided-learning/sessions/${session.id}/coding-run`, {
        method: 'POST',
        accessToken,
        body: JSON.stringify({
          problemId: activeProblem.id,
          code: codeDraft,
          language: activeProblem.language,
        }),
      });
      setCodeEvaluation(res.evaluation);
      await queryClient.invalidateQueries({ queryKey: ['guided-learning', 'memory'] });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to evaluate code submission.');
    } finally {
      setRunningCode(false);
    }
  }

  const memory = memoryQuery.data?.memory ?? null;
  const currentSectionIndex = session
    ? TEACHING_SECTIONS.indexOf(session.currentTeachingSection)
    : 0;
  const relatedVideo = relatedVideosQuery.data?.videos?.[0] ?? null;

  return (
    <PageSection
      title="Guided Learning Mode"
      description="Sequential AI teaching personalized with MongoDB Learner Memory, Whiteboard diagrams, YouTube lessons, and Pause/Resume persistence."
      stageTag="Guided Learning Part 2"
    >
      {!user && (
        <Alert tone="warning" title="Sign in required">
          <Link to="/login" className="font-semibold underline">
            Sign in
          </Link>{' '}
          to launch Guided Learning and persist your session progress.
        </Alert>
      )}

      {notice && <Alert tone="success">{notice}</Alert>}
      {error && <Alert tone="error">{error}</Alert>}

      {memory && (
        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle>Learner Memory Snapshot</CardTitle>
                <CardDescription>
                  Synchronized across profile, course progress, mastery, revisions, and coding
                  activity.
                </CardDescription>
              </div>
              <Badge tone="brand">
                {memory.learnerProfile?.fullName ?? user?.email ?? 'Authenticated Student'}
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-4 text-xs">
            <div className="tactile-surface rounded-2xl p-3">
              <p className="font-bold text-[#64748B] uppercase">Weak / Revision Concepts</p>
              <p className="mt-1 font-semibold text-[#18212F]">
                {memory.weakConcepts.length > 0 ? memory.weakConcepts.join(', ') : 'None flagged'}
              </p>
            </div>
            <div className="tactile-surface rounded-2xl p-3">
              <p className="font-bold text-[#64748B] uppercase">Mastered Concepts</p>
              <p className="mt-1 font-semibold text-[#18212F]">
                {memory.masteredConcepts.length > 0
                  ? memory.masteredConcepts.join(', ')
                  : 'In progress'}
              </p>
            </div>
            <div className="tactile-surface rounded-2xl p-3">
              <p className="font-bold text-[#64748B] uppercase">Pending Revisions</p>
              <p className="mt-1 font-semibold text-[#18212F]">
                {memory.revisionSchedules.filter((r) => r.status === 'pending').length} scheduled
              </p>
            </div>
            <div className="tactile-surface rounded-2xl p-3">
              <p className="font-bold text-[#64748B] uppercase">Coding Solved</p>
              <p className="mt-1 font-semibold text-[#18212F]">
                {memory.codingPerformance.totalSolved} problems (
                {memory.codingPerformance.streakDays}d streak)
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {starting ? (
        <Card>
          <CardContent className="py-6 text-sm text-[#64748B]">
            Loading course progress, learner memory, and next pending concept...
          </CardContent>
        </Card>
      ) : session ? (
        <Card className="overflow-hidden">
          <div className="neu-tint-sky mx-5 mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl px-5 py-4">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider">
                {session.courseTitle}
              </p>
              <h2 className="mt-0.5 text-lg font-bold">{session.topicTitle}</h2>
              <p className="mt-1 text-xs opacity-90">
                <Clock className="mr-1 inline h-3.5 w-3.5" aria-hidden="true" />
                Last active: {new Date(session.lastActiveAt).toLocaleString()} &middot; Completed{' '}
                {session.completedSections.length}/{TEACHING_SECTIONS.length} sections
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {paused && <Badge tone="warning">Paused</Badge>}
              <Badge tone={statusBadgeTone(session.status)}>{session.status}</Badge>
            </div>
          </div>

          <CardContent className="space-y-4 pt-5">
            {session.status === 'Assessment Pending' && (
              <Alert tone="info" title="All Teaching Sections Completed — Assessment Pending">
                You have completed all guided teaching sections for{' '}
                <strong>{session.topicTitle}</strong>. Generate your Part 3 Topic Assessment below.{' '}
                <Button
                  type="button"
                  size="sm"
                  className="ml-2"
                  disabled={assessmentLoading}
                  onClick={() => void handleGenerateAssessment()}
                >
                  {assessmentLoading ? 'Generating...' : 'Generate Topic Assessment'}
                </Button>
              </Alert>
            )}

            <div className="grid gap-3 sm:grid-cols-2">
              {TEACHING_SECTIONS.map((secId) => {
                const isDone = session.completedSections.includes(secId);
                const isCurrent = session.currentTeachingSection === secId;
                const info = SECTION_LABELS[secId];
                return (
                  <button
                    key={secId}
                    type="button"
                    disabled={updating || paused}
                    onClick={() => void handleUpdateSession({ currentTeachingSection: secId })}
                    className={`rounded-2xl p-4 text-left transition-all ${
                      isCurrent
                        ? 'neu-option-active ring-2 ring-blue-500 bg-gradient-to-br from-blue-50/95 via-indigo-50/85 to-cyan-50/90 shadow-[0_0_22px_rgba(59,130,246,0.32)]'
                        : 'tactile-surface'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className={`text-sm font-bold ${isCurrent ? 'text-blue-700' : 'text-[#18212F]'}`}>
                        {info.title}
                      </span>
                      <Badge tone={isDone ? 'success' : isCurrent ? 'brand' : 'neutral'}>
                        {isDone ? 'Completed' : isCurrent ? 'Current Section' : 'Pending'}
                      </Badge>
                    </div>
                    <p className="mt-1.5 text-xs text-[#475569]">{info.summary}</p>
                  </button>
                );
              })}
            </div>

            {/* Sequential Controls: Previous, Next, Pause, Resume, Teach, Whiteboard, YouTube */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={updating || paused || currentSectionIndex === 0}
                  onClick={handlePreviousSection}
                >
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Previous</span>
                </Button>
                <Button
                  type="button"
                  size="sm"
                  disabled={updating || paused}
                  onClick={() =>
                    void handleUpdateSession({
                      completedSection: session.currentTeachingSection,
                    })
                  }
                >
                  <span>Next</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Button>
                {paused ? (
                  <Button type="button" size="sm" variant="secondary" onClick={handleResumeSession}>
                    <Play className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Resume</span>
                  </Button>
                ) : (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={updating}
                    onClick={() => void handlePauseSession()}
                  >
                    <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Pause</span>
                  </Button>
                )}
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  disabled={teachingLoading || paused}
                  onClick={() => void teachSection(session)}
                >
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{teachingLoading ? 'Teaching...' : 'Teach Current Section'}</span>
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={showWhiteboard ? 'secondary' : 'primary'}
                  onClick={() => setShowWhiteboard((prev) => !prev)}
                  className={
                    showWhiteboard
                      ? 'ring-2 ring-[#4285F4]'
                      : '!bg-[linear-gradient(135deg,#4285F4_0%,#EA4335_35%,#FBBC05_68%,#34A853_100%)] !text-white !border-white/70'
                  }
                >
                  <PenTool className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{showWhiteboard ? 'Hide Whiteboard' : 'AI Whiteboard'}</span>
                </Button>
              </div>

              <div className="flex flex-wrap gap-2">
                {relatedVideo && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      navigate(`/video-tutor/${encodeURIComponent(relatedVideo.videoId)}`)
                    }
                  >
                    <Video className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Watch Video Lesson</span>
                  </Button>
                )}
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={updating}
                  onClick={() =>
                    void handleUpdateSession({
                      status: 'Revision Required',
                      revisionReason: `Needs revision on ${session.topicTitle}`,
                    })
                  }
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Flag Revision</span>
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => navigate('/course-journey')}
                >
                  <Compass className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Learning Path Map</span>
                </Button>
              </div>
            </div>

            {/* AI Teaching Explanation & Examples */}
            {teachingResponse && (
              <div className="tactile-surface rounded-2xl p-4 space-y-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-[#5B21B6]">
                    AI Tutor · {SECTION_LABELS[session.currentTeachingSection].title} (
                    {teachingResponse.provider})
                  </span>
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        isSpeaking ? stopSpeaking() : speakText(teachingResponse.output.answer)
                      }
                    >
                      {isSpeaking ? (
                        <>
                          <Square className="h-3 w-3 text-red-500" aria-hidden="true" />
                          <span>Stop</span>
                        </>
                      ) : (
                        <>
                          <Volume2 className="h-3 w-3 text-[#2563EB]" aria-hidden="true" />
                          <span>Listen</span>
                        </>
                      )}
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant={autoSpeak ? 'secondary' : 'outline'}
                      onClick={() => setAutoSpeak((p) => !p)}
                    >
                      {autoSpeak ? (
                        <Volume2 className="h-3 w-3" aria-hidden="true" />
                      ) : (
                        <VolumeX className="h-3 w-3" aria-hidden="true" />
                      )}
                      <span>Auto Voice: {autoSpeak ? 'On' : 'Off'}</span>
                    </Button>
                  </div>
                </div>
                <FormattedAiText text={teachingResponse.output.answer} />
                {teachingResponse.output.realWorldExample && (
                  <div className="neu-tint-mint rounded-xl p-3">
                    <p className="font-bold uppercase tracking-wide">Real-World Example</p>
                    <div className="mt-1">
                      <FormattedAiText text={teachingResponse.output.realWorldExample} />
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Text & Voice Questions for Current Section */}
            <form onSubmit={handleAskQuestionSubmit} className="space-y-2 pt-1">
              <Input
                label="Ask a question about this teaching section"
                value={questionInput}
                onChange={(e) => setQuestionInput(e.target.value)}
                placeholder={`Ask about ${session.topicTitle}...`}
                disabled={paused}
              />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant={isListening ? 'secondary' : 'outline'}
                  disabled={teachingLoading || paused}
                  onClick={handleToggleVoiceInput}
                >
                  {isListening ? (
                    <>
                      <MicOff className="h-3.5 w-3.5 text-red-500" aria-hidden="true" />
                      <span>Stop Voice</span>
                    </>
                  ) : (
                    <>
                      <Mic className="h-3.5 w-3.5 text-[#2563EB]" aria-hidden="true" />
                      <span>Voice Ask</span>
                    </>
                  )}
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={teachingLoading || paused || !questionInput.trim()}
                >
                  <Send className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{teachingLoading ? 'Thinking...' : 'Ask AI Tutor'}</span>
                </Button>
              </div>
              {voiceStatus && (
                <p className="text-xs font-medium text-[#2563EB]" role="status">
                  {voiceStatus}
                </p>
              )}
            </form>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Start or Resume Guided Learning</CardTitle>
            <CardDescription>
              Launch Guided Learning from your Daily Routine or start an enrolled course below.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            <Button
              type="button"
              size="sm"
              onClick={() => void handleStartOrResume('cs-mern-fullstack')}
            >
              <Play className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Start MERN Stack Guided Session</span>
            </Button>
            <Button type="button" size="sm" variant="outline" onClick={() => navigate('/roadmap')}>
              <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Go to Daily Routine</span>
            </Button>
          </CardContent>
        </Card>
      )}

      {showWhiteboard && session && (
        <Card>
          <CardContent className="pt-5">
            <WhiteboardEmbed
              contextHint={
                whiteboardPromptOverride ??
                `Explain visually for "${session.topicTitle}" — ${SECTION_LABELS[session.currentTeachingSection].title}: ${SECTION_LABELS[session.currentTeachingSection].summary}`
              }
              minHeightClass="h-[720px]"
              onClose={() => {
                setShowWhiteboard(false);
                setWhiteboardPromptOverride(null);
              }}
            />
          </CardContent>
        </Card>
      )}

      {/* Part 3: Topic Assessment & Adaptive Revision */}
      {session && (
        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle>Part 3: Topic Assessment &amp; Adaptive Revision</CardTitle>
                <CardDescription>
                  Conceptual, application-based, and practical evaluation for {session.topicTitle}.
                </CardDescription>
              </div>
              <Button
                type="button"
                size="sm"
                disabled={assessmentLoading}
                onClick={() => void handleGenerateAssessment()}
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {activeAssessment ? 'Generate Fresh Assessment' : 'Start Topic Assessment'}
                </span>
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {activeAssessment && activeAssessment.status === 'pending' && (
              <form onSubmit={handleSubmitAssessment} className="space-y-4">
                <div className="flex items-center justify-between text-xs text-[#64748B]">
                  <span>Attempt #{activeAssessment.attemptNumber}</span>
                  <span>Mastery threshold: {activeAssessment.masteryThresholdPercent}%</span>
                </div>
                {activeAssessment.questions.map((q, idx) => (
                  <div key={q.id} className="tactile-surface rounded-2xl p-4 space-y-2 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <Badge tone="brand">{q.category}</Badge>
                      <span className="font-semibold text-[#64748B]">{q.conceptName}</span>
                    </div>
                    <p className="text-sm font-bold text-[#18212F]">
                      {idx + 1}. {q.prompt}
                    </p>
                    {q.type === 'mcq' && q.options ? (
                      <div className="space-y-1.5 pt-1">
                        {q.options.map((opt) => (
                          <label
                            key={opt.id}
                            className="flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 hover:border-blue-400"
                          >
                            <input
                              type="radio"
                              name={q.id}
                              checked={assessmentAnswers[q.id]?.selectedOptionId === opt.id}
                              onChange={() =>
                                setAssessmentAnswers((prev) => ({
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
                        rows={3}
                        value={assessmentAnswers[q.id]?.textAnswer ?? ''}
                        onChange={(e) =>
                          setAssessmentAnswers((prev) => ({
                            ...prev,
                            [q.id]: { textAnswer: e.target.value },
                          }))
                        }
                        placeholder="Write your practical answer..."
                        className="tactile-input w-full rounded-xl p-3 text-xs"
                      />
                    )}
                  </div>
                ))}
                <Button type="submit" size="sm" disabled={assessmentLoading}>
                  {assessmentLoading ? 'Evaluating...' : 'Submit Topic Assessment'}
                </Button>
              </form>
            )}

            {activeAssessment && activeAssessment.status === 'evaluated' && (
              <div className="space-y-3">
                <Alert
                  tone={activeAssessment.passed ? 'success' : 'warning'}
                  title={
                    activeAssessment.passed
                      ? `Mastery Achieved (${activeAssessment.scorePercent}%)`
                      : `Revision Required (${activeAssessment.scorePercent}% < ${activeAssessment.masteryThresholdPercent}%)`
                  }
                >
                  {activeAssessment.revisionGuidance}
                </Alert>

                {activeAssessment.prerequisiteReviewRecommended && (
                  <Alert tone="info" title="Prerequisite Review Recommended">
                    Multiple struggles detected. Revisit core prerequisites before your next
                    attempt.
                  </Alert>
                )}

                {!activeAssessment.passed && activeAssessment.weakConcepts.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      onClick={() =>
                        void teachSection(
                          session,
                          `Re-teach using a different real-world analogy and clear examples for my weak concepts: ${activeAssessment.weakConcepts.join(', ')}`,
                        )
                      }
                    >
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Re-Teach Weak Concepts</span>
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setWhiteboardPromptOverride(
                          activeAssessment.whiteboardDiagramPrompt ??
                          `Explain ${activeAssessment.weakConcepts.join(', ')} visually`,
                        );
                        setShowWhiteboard(true);
                      }}
                    >
                      <PenTool className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Diagram Weak Concepts</span>
                    </Button>
                  </div>
                )}

                {activeAssessment.passed && nextRecommendedTopic && (
                  <Button
                    type="button"
                    size="sm"
                    onClick={() =>
                      void handleStartOrResume(session.courseId, nextRecommendedTopic.topicId)
                    }
                  >
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Advance to Next Topic: {nextRecommendedTopic.topicTitle}</span>
                  </Button>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Part 3: Integrated Coding Practice (Easy, Medium, Difficult) */}
      {session && codingProblems.length > 0 && activeProblem && (
        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle>
                  <Code2 className="mr-1.5 inline h-4 w-4" aria-hidden="true" />
                  Topic Coding &amp; Practical Practice
                </CardTitle>
                <CardDescription>
                  Solve Easy, Medium, and Difficult challenges related to {session.topicTitle}.
                </CardDescription>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {codingProblems.map((prob) => (
                  <Button
                    key={prob.id}
                    type="button"
                    size="sm"
                    variant={activeProblem.id === prob.id ? 'primary' : 'outline'}
                    onClick={() => {
                      setSelectedProblemId(prob.id);
                      setCodeDraft(prob.starterCode);
                      setCodeEvaluation(null);
                    }}
                  >
                    {prob.difficulty.toUpperCase()}
                  </Button>
                ))}
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            <div className="tactile-surface rounded-2xl p-4 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-bold text-[#18212F]">{activeProblem.title}</p>
                <Badge tone="brand">{activeProblem.language}</Badge>
              </div>
              <p className="text-[#334155]">{activeProblem.prompt}</p>
            </div>

            <textarea
              aria-label="Guided Coding Editor"
              rows={7}
              value={codeDraft}
              onChange={(e) => setCodeDraft(e.target.value)}
              className="w-full rounded-2xl border border-slate-300 bg-slate-950 p-4 font-mono text-xs text-emerald-300"
            />

            <div className="flex flex-wrap items-center justify-between gap-2">
              <Button
                type="button"
                size="sm"
                disabled={runningCode || !codeDraft.trim()}
                onClick={() => void handleRunCode()}
              >
                <Play className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{runningCode ? 'Evaluating...' : 'Run & Evaluate Test Cases'}</span>
              </Button>
            </div>

            {codeEvaluation && (
              <div className="space-y-2">
                <Alert
                  tone={codeEvaluation.passed ? 'success' : 'warning'}
                  title={`${codeEvaluation.passedCount}/${codeEvaluation.totalCount} Test Cases Passed (${codeEvaluation.scorePercent}%)`}
                >
                  {codeEvaluation.feedback}
                </Alert>
                {codeEvaluation.testResults.map((tr) => (
                  <div
                    key={tr.id}
                    className="tactile-surface flex flex-wrap items-center justify-between gap-2 rounded-xl p-2.5"
                  >
                    <span className="font-semibold text-[#18212F]">{tr.label}</span>
                    <Badge tone={tr.passed ? 'success' : 'warning'}>
                      {tr.passed ? 'PASS' : `FAIL (${tr.actualOutput})`}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {courseProgress && (
        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle>{courseProgress.courseTitle} — Synchronized Topic Map</CardTitle>
                <CardDescription>
                  Live status synchronized with MongoDB ({courseProgress.overallPercent}% overall)
                </CardDescription>
              </div>
              <Badge tone="brand">{courseProgress.overallPercent}% Complete</Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-2">
            {courseProgress.topics.map((topic) => (
              <div
                key={topic.topicId}
                className="tactile-surface flex flex-wrap items-center justify-between gap-2 rounded-2xl p-3 text-xs"
              >
                <div>
                  <p className="font-bold text-[#18212F]">{topic.topicTitle}</p>
                  <p className="text-[#64748B]">
                    Sections: {topic.completedSections.length}/{TEACHING_SECTIONS.length}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge tone={statusBadgeTone(topic.status)}>{topic.status}</Badge>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => void handleStartOrResume(courseProgress.courseId, topic.topicId)}
                  >
                    Focus Topic
                  </Button>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </PageSection>
  );
}
