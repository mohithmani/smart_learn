import {
  AI_TASK_TYPES,
  type AiRouterResponse,
  type AiRouterTaskType,
  type AiTaskType,
  type CourseEnrolment,
  type CourseRecord,
  type LearnerProfile,
  type SpecializationSyllabus,
} from '@focusly/shared';
import { useQuery } from '@tanstack/react-query';
import { Mic, MicOff, PenTool, Square, Volume2, VolumeX } from 'lucide-react';
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { PageSection } from '../../components/layout/PageSection.js';
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  FormattedAiText,
  Select,
  WhiteboardEmbed,
} from '../../components/ui/index.js';
import { ApiError, apiRequest } from '../../lib/apiClient.js';
import { useAuthStore } from '../../lib/authStore.js';
import { startVoiceRecognition } from '../../lib/voiceInput.js';

const HIDDEN_COURSE_IDS = new Set([
  'course-ts-fullstack',
  'course-mern-react',
  'course-aiml-python',
  'course-cloud-devops',
  'course-cybersecurity',
]);

const TUTOR_ROUTER_OPTIONS: Array<{ value: AiRouterTaskType; label: string }> = [
  { value: 'follow_up', label: 'Standard Tutor' },
  { value: 'whiteboard_diagram', label: 'Whiteboard Explanation' },
];

const EXPLANATION_ROUTER_OPTIONS: Array<{ value: AiRouterTaskType; label: string }> = [
  { value: 'basic_explanation', label: 'Basic Explanation' },
  { value: 'deep_explanation', label: 'Deep Explanation' },
];

const ASSESSMENT_ROUTER_OPTIONS: Array<{ value: AiRouterTaskType; label: string }> = [
  { value: 'easy_assessment', label: 'Easy Assessment' },
  { value: 'medium_assessment', label: 'Medium Assessment' },
  { value: 'hard_assessment', label: 'Hard Assessment' },
];

const TASK_TO_ROUTER: Record<AiTaskType, AiRouterTaskType> = {
  tutor: 'follow_up',
  explanation: 'basic_explanation',
  assessment_draft: 'medium_assessment',
};

function getRouterDifficulty(
  routerTaskType: AiRouterTaskType,
): 'beginner' | 'intermediate' | 'advanced' {
  if (routerTaskType === 'easy_assessment' || routerTaskType === 'basic_explanation') {
    return 'beginner';
  }
  if (routerTaskType === 'hard_assessment' || routerTaskType === 'deep_explanation') {
    return 'advanced';
  }
  return 'intermediate';
}

function RealWorldAndImagesBlock({
  realWorldExample,
  citations,
  relatedImages,
}: {
  realWorldExample?: string;
  citations?: Array<{ title: string; url?: string }>;
  relatedImages?: Array<{
    title: string;
    imageUrl: string;
    sourceUrl: string;
    sourceName: string;
  }>;
}) {
  const websiteCitations = (citations ?? []).filter((c) => Boolean(c.url));
  return (
    <>
      {realWorldExample && (
        <div className="rounded-2xl border border-[#DFD2C3] bg-[#FBF6EE] p-4 space-y-1.5">
          <p className="text-xs font-bold uppercase tracking-wide text-[#9A4B2C]">
            Real-World Example
          </p>
          <FormattedAiText text={realWorldExample} />
          {websiteCitations.length > 0 && (
            <div className="pt-2 border-t border-[#E5D9CA] space-y-1">
              <p className="text-[11px] font-bold uppercase tracking-wide text-[#7A5843]">
                Reference Websites (Gemini)
              </p>
              <div className="flex flex-wrap gap-2">
                {websiteCitations.map((site, idx) => (
                  <a
                    key={`${site.url}-${idx}`}
                    href={site.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 rounded-xl border border-[#DFD2C3] bg-white px-2.5 py-1 text-xs font-semibold text-[#2563EB] hover:border-[#2563EB]"
                  >
                    <span>{site.title}</span>
                    <span aria-hidden="true">↗</span>
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {relatedImages && relatedImages.length > 0 && (
        <div className="space-y-2 pt-1">
          <p className="text-xs font-bold uppercase tracking-wide text-[#3B261D]">
            Related Topic Visuals
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            {relatedImages.map((img) => (
              <a
                key={img.imageUrl}
                href={img.sourceUrl}
                target="_blank"
                rel="noreferrer"
                className="group overflow-hidden rounded-2xl border border-[#E5D9CA] bg-white transition hover:border-[#C26945]"
              >
                <div className="aspect-video w-full overflow-hidden bg-[#FAF9F6]">
                  <img
                    src={img.imageUrl}
                    alt={img.title}
                    className="h-full w-full object-contain p-2 transition group-hover:scale-[1.02]"
                    loading="lazy"
                  />
                </div>
                <div className="border-t border-[#EAE8E2] px-3 py-2 text-xs">
                  <p className="font-semibold text-[#1E2422]">{img.title}</p>
                  <p className="text-[11px] text-[#7A5843]">{img.sourceName} ↗</p>
                </div>
              </a>
            ))}
          </div>
        </div>
      )}
    </>
  );
}

export function AiTutorPage() {
  const { accessToken, user } = useAuthStore();
  const [task, setTask] = useState<AiTaskType>('tutor');
  const [routerTaskType, setRouterTaskType] = useState<AiRouterTaskType>('follow_up');

  function handleTaskModeChange(nextTask: AiTaskType) {
    setTask(nextTask);
    setRouterTaskType(TASK_TO_ROUTER[nextTask]);
  }
  const [selectedCourseKey, setSelectedCourseKey] = useState<string>('general');
  const [question, setQuestion] = useState('');
  const [routerResponse, setRouterResponse] = useState<AiRouterResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Voice Input (STT) & Voice Response (TTS) states
  const [isListening, setIsListening] = useState(false);
  const [voiceStatus, setVoiceStatus] = useState<string | null>(null);
  const [autoSpeak, setAutoSpeak] = useState(true);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [showWhiteboard, setShowWhiteboard] = useState(false);
  const recognitionRef = useRef<{ stop: () => void } | null>(null);
  const lastSpokenRef = useRef<string | null>(null);

  const specsQuery = useQuery({
    queryKey: ['catalog', 'cs-specializations'],
    queryFn: () =>
      apiRequest<{ specializations: SpecializationSyllabus[] }>('/catalog/cs-specializations'),
  });

  const coursesQuery = useQuery({
    queryKey: ['catalog', 'courses'],
    queryFn: () => apiRequest<{ courses: CourseRecord[] }>('/catalog/courses'),
  });

  const profileQuery = useQuery({
    queryKey: ['learners', 'me', 'profile', user?.id],
    queryFn: () =>
      apiRequest<{ profile: LearnerProfile | null }>('/learners/me/profile', { accessToken }),
    enabled: Boolean(user && accessToken),
  });

  const enrolmentsQuery = useQuery({
    queryKey: ['catalog', 'enrolments', user?.id],
    queryFn: () =>
      apiRequest<{ enrolments: CourseEnrolment[] }>('/catalog/enrolments/me', { accessToken }),
    enabled: Boolean(user && accessToken),
  });

  const enrolledSpecId = profileQuery.data?.profile?.specializationId ?? null;
  const enrolledCourseIds = new Set(
    (enrolmentsQuery.data?.enrolments ?? []).map((e) => e.courseId),
  );

  const courseOptions: Array<{
    value: string;
    label: string;
    topicLabel: string;
    courseId?: string;
  }> = [
    {
      value: 'general',
      label: 'General (Study Doubts)',
      topicLabel: 'General Study Doubts',
    },
  ];

  for (const spec of specsQuery.data?.specializations ?? []) {
    const isEnrolled = enrolledSpecId === spec.specializationId;
    courseOptions.push({
      value: `spec:${spec.specializationId}`,
      label: `${spec.name} (${isEnrolled ? 'Enrolled' : 'Not Enrolled'})`,
      topicLabel: spec.name,
    });
  }

  for (const course of coursesQuery.data?.courses ?? []) {
    if (HIDDEN_COURSE_IDS.has(course.id)) continue;
    const isEnrolled = enrolledCourseIds.has(course.id);
    courseOptions.push({
      value: `course:${course.id}`,
      label: `${course.title} (${isEnrolled ? 'Enrolled' : 'Not Enrolled'})`,
      topicLabel: course.title,
      courseId: course.id,
    });
  }

  const activeCourseOption =
    courseOptions.find((opt) => opt.value === selectedCourseKey) ?? courseOptions[0]!;

  function stripMarkdownForSpeech(raw: string): string {
    return raw
      .replace(/```[\s\S]*?```/g, ' Code example shown on screen. ')
      .replace(/`([^`]+)`/g, '$1')
      .replace(/!\[.*?\]\(.*?\)/g, '')
      .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
      .replace(/[#*_~>-]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function stopSpeaking() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  }

  const speakText = useCallback((text: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setVoiceStatus('Text-to-speech is not supported in this browser.');
      return;
    }
    const clean = stripMarkdownForSpeech(text);
    if (!clean) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(clean);
    utterance.lang = 'en-US';
    utterance.rate = 1;
    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    window.speechSynthesis.speak(utterance);
  }, []);

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  useEffect(() => {
    if (!routerResponse || !autoSpeak) return;
    const combined = [
      routerResponse.output.answer,
      routerResponse.output.realWorldExample
        ? `Real-world example: ${routerResponse.output.realWorldExample}`
        : '',
    ]
      .filter(Boolean)
      .join('. ');
    if (combined && lastSpokenRef.current !== combined) {
      lastSpokenRef.current = combined;
      speakText(combined);
    }
  }, [routerResponse, autoSpeak, speakText]);

  async function submitQuestionText(questionText: string, forceSpeak = false) {
    setError(null);
    if (!accessToken) {
      setError('Please sign in to ask the AI Tutor.');
      return;
    }
    if (!questionText.trim()) return;
    stopSpeaking();
    setLoading(true);
    try {
      const data = await apiRequest<AiRouterResponse>('/tutor/route', {
        method: 'POST',
        accessToken,
        body: JSON.stringify({
          topic: activeCourseOption.topicLabel,
          taskType: routerTaskType,
          difficulty: getRouterDifficulty(routerTaskType),
          question: questionText,
          courseId: activeCourseOption.courseId,
          consentToAiProcessing: true,
          allowExternalCloud: true,
        }),
      });
      if (forceSpeak && !autoSpeak) {
        setAutoSpeak(true);
      }
      lastSpokenRef.current = null;
      setRouterResponse(data);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to reach AI Router');
    } finally {
      setLoading(false);
    }
  }

  async function handleAskViaRouter(e: FormEvent) {
    e.preventDefault();
    await submitQuestionText(question, false);
  }

  function handleToggleVoiceInput() {
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      setVoiceStatus(null);
      return;
    }

    stopSpeaking();
    recognitionRef.current = startVoiceRecognition({
      listeningPrompt: 'Listening... Speak your study question.',
      onInterim: (transcript) => setQuestion(transcript),
      onFinal: (transcript) => {
        setQuestion(transcript);
        void submitQuestionText(transcript, true);
      },
      onStatus: setVoiceStatus,
      onListeningChange: setIsListening,
    });
  }

  const activeDeviation = routerResponse?.output.conceptDeviation
    ? (routerResponse.output.deviationReason ??
      'Your question appears unrelated to study or your selected course topic.')
    : null;

  return (
    <PageSection
      title="AI Tutor"
      description="Routine explanations, tutoring, and practice drafting powered by local Gemma 3 4B with Gemini AI backup."
      stageTag="Step 11"
    >
      {!user && (
        <Alert tone="warning" title="Sign in required">
          <Link to="/login" className="font-semibold underline">
            Sign in
          </Link>{' '}
          to interact with the AI Tutor.
        </Alert>
      )}

      {error && <Alert tone="error">{error}</Alert>}

      <Card className="overflow-hidden">
        <div className="neu-tint-sky mx-5 mt-5 rounded-2xl px-5 py-4 shadow-[-3px_-3px_8px_rgba(255,255,255,0.85),4px_5px_12px_rgba(148,163,184,0.22)]">
          <p className="text-[11px] font-bold uppercase tracking-wider">
            Local Gemma 3 4B · Gemini Backup
          </p>
          <h2 className="mt-0.5 text-lg font-bold">Ask a Question</h2>
          <p className="mt-1 text-xs opacity-90">
            Choose a course (enrolled or not enrolled) or General for study doubts, then ask your
            question directly.
          </p>
        </div>
        <CardContent className="pt-5">
          <form onSubmit={handleAskViaRouter} className="space-y-4">
            <Select
              label="Course / Study Context"
              value={selectedCourseKey}
              onChange={(e) => setSelectedCourseKey(e.target.value)}
              options={courseOptions.map((opt) => ({
                value: opt.value,
                label: opt.label,
              }))}
            />

            <div className="grid gap-3 sm:grid-cols-2">
              <Select
                label="Task Mode"
                value={task}
                onChange={(e) => handleTaskModeChange(e.target.value as AiTaskType)}
                options={AI_TASK_TYPES.map((t) => ({
                  value: t,
                  label: t.replace(/_/g, ' '),
                }))}
              />
              {task === 'tutor' && (
                <Select
                  label="AI Router Option"
                  value={routerTaskType}
                  onChange={(e) => setRouterTaskType(e.target.value as AiRouterTaskType)}
                  options={TUTOR_ROUTER_OPTIONS}
                />
              )}
              {task === 'explanation' && (
                <Select
                  label="AI Router Option"
                  value={routerTaskType}
                  onChange={(e) => setRouterTaskType(e.target.value as AiRouterTaskType)}
                  options={EXPLANATION_ROUTER_OPTIONS}
                />
              )}
              {task === 'assessment_draft' && (
                <Select
                  label="AI Router Option"
                  value={routerTaskType}
                  onChange={(e) => setRouterTaskType(e.target.value as AiRouterTaskType)}
                  options={ASSESSMENT_ROUTER_OPTIONS}
                />
              )}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="tutor-question" className="block text-sm font-medium text-slate-900">
                Your Question
              </label>
              <textarea
                id="tutor-question"
                rows={4}
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="Ask a study question related to your selected course or general study doubts..."
                className="tactile-input w-full rounded-2xl p-3 text-sm text-[#1E2422] focus-visible:border-[#86E3C0] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#AEEAD3]/60"
                required
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  variant={isListening ? 'secondary' : 'outline'}
                  size="sm"
                  onClick={handleToggleVoiceInput}
                  disabled={loading}
                >
                  {isListening ? (
                    <>
                      <MicOff className="h-4 w-4 text-red-500" aria-hidden="true" />
                      <span>Stop Listening</span>
                    </>
                  ) : (
                    <>
                      <Mic className="h-4 w-4 text-[#2563EB]" aria-hidden="true" />
                      <span>Speak Question</span>
                    </>
                  )}
                </Button>
                <Button
                  type="button"
                  variant={autoSpeak ? 'secondary' : 'outline'}
                  size="sm"
                  aria-pressed={autoSpeak}
                  onClick={() => {
                    if (autoSpeak) stopSpeaking();
                    setAutoSpeak((prev) => !prev);
                  }}
                >
                  {autoSpeak ? (
                    <>
                      <Volume2 className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                      <span>Voice Response: On</span>
                    </>
                  ) : (
                    <>
                      <VolumeX className="h-4 w-4" aria-hidden="true" />
                      <span>Voice Response: Off</span>
                    </>
                  )}
                </Button>
                <Button
                  type="button"
                  variant={showWhiteboard ? 'secondary' : 'primary'}
                  size="sm"
                  aria-pressed={showWhiteboard}
                  onClick={() => setShowWhiteboard((prev) => !prev)}
                  className={
                    showWhiteboard
                      ? 'ring-2 ring-[#4285F4] shadow-[0_0_20px_rgba(66,133,244,0.55),0_0_24px_rgba(52,168,83,0.35)]'
                      : '!bg-[linear-gradient(135deg,#4285F4_0%,#EA4335_35%,#FBBC05_68%,#34A853_100%)] !text-white !border-white/70 [text-shadow:0_1px_2px_rgba(0,0,0,0.45)] shadow-[0_0_18px_rgba(66,133,244,0.5),0_0_26px_rgba(52,168,83,0.32),0_4px_12px_rgba(234,67,53,0.28)] hover:brightness-105 hover:shadow-[0_0_24px_rgba(66,133,244,0.7),0_0_32px_rgba(251,188,5,0.45)]'
                  }
                >
                  <PenTool className="h-4 w-4" aria-hidden="true" />
                  <span>{showWhiteboard ? 'Hide Whiteboard' : 'AI Whiteboard'}</span>
                </Button>
              </div>
              <Button type="submit" disabled={loading}>
                {loading ? 'Thinking...' : 'Ask AI'}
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

      {routerResponse && (
        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle>AI Router Response</CardTitle>
              <div className="flex flex-wrap items-center gap-1.5">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    isSpeaking
                      ? stopSpeaking()
                      : speakText(
                          [
                            routerResponse.output.answer,
                            routerResponse.output.realWorldExample
                              ? `Real-world example: ${routerResponse.output.realWorldExample}`
                              : '',
                          ]
                            .filter(Boolean)
                            .join('. '),
                        )
                  }
                >
                  {isSpeaking ? (
                    <>
                      <Square className="h-3.5 w-3.5 text-red-600" aria-hidden="true" />
                      <span>Stop Voice</span>
                    </>
                  ) : (
                    <>
                      <Volume2 className="h-3.5 w-3.5 text-[#2563EB]" aria-hidden="true" />
                      <span>Listen</span>
                    </>
                  )}
                </Button>
                <Badge tone="brand">{routerResponse.mode}</Badge>
                <Badge tone="neutral">{routerResponse.provider}</Badge>
                {routerResponse.cacheHit && <Badge tone="success">Prompt Cache Hit</Badge>}
                {routerResponse.usedFallbackTemplate && (
                  <Badge tone="warning">Fallback Template</Badge>
                )}
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-[#3B2214]">
            <FormattedAiText text={routerResponse.output.answer} />
            <RealWorldAndImagesBlock
              realWorldExample={routerResponse.output.realWorldExample}
              citations={routerResponse.output.citations}
              relatedImages={routerResponse.output.relatedImages}
            />
            <p className="text-xs text-[#7A5843]">
              Processed in {routerResponse.telemetry.processingTimeMs}ms &middot; Estimated tokens:{' '}
              {routerResponse.telemetry.estimatedTokens}
            </p>
          </CardContent>
        </Card>
      )}

      {activeDeviation && (
        <Alert tone="warning" title="Deviated Question">
          {activeDeviation} Please keep questions focused on your selected course or study doubts to
          avoid wasting AI tokens.
        </Alert>
      )}

      {showWhiteboard && (
        <Card>
          <CardContent className="pt-5">
            <WhiteboardEmbed
              contextHint={`Topic: ${activeCourseOption.topicLabel}${question.trim() ? ` — ${question.trim()}` : ''}`}
              minHeightClass="h-[740px]"
              onClose={() => setShowWhiteboard(false)}
            />
          </CardContent>
        </Card>
      )}
    </PageSection>
  );
}
