import type {
  VideoAnalysisSummary,
  VideoLearningProgress,
  VideoRecord,
  VideoTopicTimestamp,
  VideoTutorChatMessage,
  VideoTutorMode,
} from '@focusly/shared';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  BookOpen,
  Clock,
  ExternalLink,
  Mic,
  MicOff,
  Pause,
  PenTool,
  Play,
  RotateCcw,
  Send,
  Sparkles,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { PageSection } from '../../components/layout/PageSection.js';
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  FormattedAiText,
  Input,
  WhiteboardEmbed,
} from '../../components/ui/index.js';
import { ApiError, apiRequest } from '../../lib/apiClient.js';
import { useAuthStore } from '../../lib/authStore.js';
import { usePreferencesStore } from '../../lib/preferencesStore.js';
import { startVoiceRecognition } from '../../lib/voiceInput.js';

interface YTPlayerInstance {
  playVideo: () => void;
  pauseVideo: () => void;
  seekTo: (seconds: number, allowSeekAhead: boolean) => void;
  setPlaybackRate: (rate: number) => void;
  getCurrentTime: () => number;
  getDuration: () => number;
  destroy: () => void;
}

declare global {
  interface Window {
    YT?: {
      Player: new (
        element: HTMLElement | string,
        options: {
          videoId: string;
          width?: string | number;
          height?: string | number;
          playerVars?: Record<string, string | number>;
          events?: {
            onReady?: (event: { target: YTPlayerInstance }) => void;
            onStateChange?: (event: { data: number; target: YTPlayerInstance }) => void;
            onError?: (event: { data: number }) => void;
          };
        },
      ) => YTPlayerInstance;
    };
    onYouTubeIframeAPIReady?: () => void;
  }
}

const DEFAULT_VIDEO: VideoRecord = {
  videoId: 'BwuLxPH8IDs',
  title: 'TypeScript & Zod Runtime Validation Walkthrough',
  channelTitle: 'FOCUSLY Curated Engineering',
  durationLabel: '14:20',
  attribution: 'YouTube · Creator-Provided Educational Resource',
  relevanceRationale:
    'Demonstrates TypeScript strict mode and Zod runtime schema parsing at Express API boundaries.',
  courseId: 'course-ts-fullstack',
  transcriptProvenance: 'creator_provided',
};

const PLAYBACK_RATES = [0.5, 1, 1.25, 1.5, 2] as const;

function formatTimestamp(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function stripMarkdownForSpeech(raw: string): string {
  return raw
    .replace(/```[\s\S]*?```/g, ' Code example shown on screen. ')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/[#*_~>-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function VideoLessonPage() {
  const { videoId: routeVideoId } = useParams<{ videoId?: string }>();
  const [searchParams] = useSearchParams();
  const queryClient = useQueryClient();
  const { accessToken, user } = useAuthStore();
  const { captionsEnabled } = usePreferencesStore();

  const initialVideoId = routeVideoId ?? searchParams.get('v') ?? DEFAULT_VIDEO.videoId;
  const queryTitle = searchParams.get('title');
  const queryChannel = searchParams.get('channel');

  const [selectedVideo, setSelectedVideo] = useState<VideoRecord>(() => ({
    ...DEFAULT_VIDEO,
    videoId: initialVideoId,
    title:
      queryTitle ??
      (initialVideoId === DEFAULT_VIDEO.videoId
        ? DEFAULT_VIDEO.title
        : `YouTube Video (${initialVideoId})`),
    channelTitle:
      queryChannel ??
      (initialVideoId === DEFAULT_VIDEO.videoId ? DEFAULT_VIDEO.channelTitle : 'YouTube'),
  }));

  useEffect(() => {
    const nextId = routeVideoId ?? searchParams.get('v');
    if (nextId && nextId !== selectedVideo.videoId) {
      setSelectedVideo({
        ...DEFAULT_VIDEO,
        videoId: nextId,
        title: searchParams.get('title') ?? `YouTube Video (${nextId})`,
        channelTitle: searchParams.get('channel') ?? 'YouTube',
      });
      setEmbedRestricted(false);
    }
  }, [routeVideoId, searchParams, selectedVideo.videoId]);

  const [currentSeconds, setCurrentSeconds] = useState(0);
  const [durationSeconds, setDurationSeconds] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackRate, setPlaybackRate] = useState<number>(1);
  const [embedRestricted, setEmbedRestricted] = useState(false);
  const [selectedTopic, setSelectedTopic] = useState<VideoTopicTimestamp | null>(null);
  const [learnerNotes, setLearnerNotes] = useState('');
  const [question, setQuestion] = useState('');
  const [askingTutor, setAskingTutor] = useState(false);
  const [latestAnswer, setLatestAnswer] = useState<VideoTutorChatMessage | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Voice Input & Output
  const [isListening, setIsListening] = useState(false);
  const [voiceStatus, setVoiceStatus] = useState<string | null>(null);
  const [autoSpeak, setAutoSpeak] = useState(true);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [showWhiteboard, setShowWhiteboard] = useState(false);

  const playerHostRef = useRef<HTMLDivElement | null>(null);
  const ytPlayerRef = useRef<YTPlayerInstance | null>(null);
  const recognitionRef = useRef<{ stop: () => void } | null>(null);
  const resumedOnceRef = useRef<string | null>(null);
  const persistProgressRef = useRef<
    (patch: {
      lastTimestampSeconds?: number;
      durationSeconds?: number;
      completedTopicIds?: string[];
    }) => Promise<void>
  >(async () => {});

  const summaryQuery = useQuery({
    queryKey: ['video-summary', selectedVideo.videoId, user?.id],
    queryFn: () =>
      apiRequest<{ analysis: VideoAnalysisSummary }>(
        `/videos/${encodeURIComponent(selectedVideo.videoId)}/summary`,
        { accessToken },
      ),
    enabled: Boolean(user && accessToken),
  });

  const progressQuery = useQuery({
    queryKey: ['video-progress', selectedVideo.videoId, user?.id],
    queryFn: () =>
      apiRequest<{ progress: VideoLearningProgress }>(
        `/videos/${encodeURIComponent(selectedVideo.videoId)}/progress`,
        { accessToken },
      ),
    enabled: Boolean(user && accessToken),
  });

  const analysis = summaryQuery.data?.analysis ?? null;
  const progress = progressQuery.data?.progress ?? null;

  const persistProgress = useCallback(
    async (patch: {
      lastTimestampSeconds?: number;
      durationSeconds?: number;
      completedTopicIds?: string[];
    }) => {
      if (!accessToken) return;
      try {
        const res = await apiRequest<{ progress: VideoLearningProgress }>(
          `/videos/${encodeURIComponent(selectedVideo.videoId)}/progress`,
          {
            method: 'PUT',
            accessToken,
            body: JSON.stringify(patch),
          },
        );
        queryClient.setQueryData(['video-progress', selectedVideo.videoId, user?.id], res);
      } catch {
        // Non-blocking background progress sync
      }
    },
    [accessToken, queryClient, selectedVideo.videoId, user?.id],
  );

  useEffect(() => {
    persistProgressRef.current = persistProgress;
  }, [persistProgress]);

  // Sync video title/channel if summary returned richer metadata
  useEffect(() => {
    if (analysis && !queryTitle) {
      setSelectedVideo((prev) =>
        prev.videoId === analysis.videoId
          ? { ...prev, title: analysis.title, channelTitle: analysis.channelTitle }
          : prev,
      );
    }
  }, [analysis, queryTitle]);

  // Initialize Official YouTube IFrame Player API (only recreate on videoId or captions change)
  useEffect(() => {
    let destroyed = false;

    function createPlayer() {
      if (destroyed || !playerHostRef.current || !window.YT?.Player) return;
      ytPlayerRef.current?.destroy();
      ytPlayerRef.current = new window.YT.Player(playerHostRef.current, {
        videoId: selectedVideo.videoId,
        width: '100%',
        height: '100%',
        playerVars: {
          enablejsapi: 1,
          rel: 0,
          modestbranding: 1,
          cc_load_policy: captionsEnabled ? 1 : 0,
        },
        events: {
          onReady: (event) => {
            const dur = event.target.getDuration?.() ?? 0;
            if (dur > 0) setDurationSeconds(dur);
          },
          onStateChange: (event) => {
            // 1 = PLAYING, 2 = PAUSED, 0 = ENDED
            if (event.data === 1) {
              setIsPlaying(true);
            } else {
              setIsPlaying(false);
              const t = Math.floor(event.target.getCurrentTime?.() ?? 0);
              const dur = Math.floor(event.target.getDuration?.() ?? 0);
              setCurrentSeconds(t);
              if (dur > 0) setDurationSeconds(dur);
              void persistProgressRef.current({ lastTimestampSeconds: t, durationSeconds: dur });
            }
          },
          onError: (event) => {
            // 101 / 150 = embedding disabled by owner, 2/5 = invalid or unavailable
            if ([2, 5, 100, 101, 150].includes(event.data)) {
              setEmbedRestricted(true);
            }
          },
        },
      });
    }

    if (typeof window !== 'undefined') {
      if (window.YT?.Player) {
        createPlayer();
      } else {
        const existingScript = document.querySelector(
          'script[src="https://www.youtube.com/iframe_api"]',
        );
        if (!existingScript) {
          const tag = document.createElement('script');
          tag.src = 'https://www.youtube.com/iframe_api';
          document.head.appendChild(tag);
        }
        const prevReady = window.onYouTubeIframeAPIReady;
        window.onYouTubeIframeAPIReady = () => {
          prevReady?.();
          createPlayer();
        };
      }
    }

    return () => {
      destroyed = true;
      ytPlayerRef.current?.destroy();
      ytPlayerRef.current = null;
    };
  }, [selectedVideo.videoId, captionsEnabled]);

  // Resume once from saved timestamp without recreating the player
  useEffect(() => {
    const saved = Math.floor(progress?.lastTimestampSeconds ?? 0);
    if (saved > 0 && resumedOnceRef.current !== selectedVideo.videoId) {
      resumedOnceRef.current = selectedVideo.videoId;
      setCurrentSeconds(saved);
      ytPlayerRef.current?.seekTo?.(saved, true);
    }
  }, [progress?.lastTimestampSeconds, selectedVideo.videoId]);

  // Poll live playback timestamp while playing
  useEffect(() => {
    if (!isPlaying) return;
    const interval = window.setInterval(() => {
      const t = ytPlayerRef.current?.getCurrentTime?.();
      if (typeof t === 'number' && !Number.isNaN(t)) {
        setCurrentSeconds(Math.floor(t));
      }
    }, 1000);
    return () => window.clearInterval(interval);
  }, [isPlaying]);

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
    const clean = stripMarkdownForSpeech(text);
    if (!clean) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(clean);
    utterance.lang = 'en-US';
    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    window.speechSynthesis.speak(utterance);
  }

  function handleSeekBy(deltaSeconds: number) {
    const liveTime = ytPlayerRef.current?.getCurrentTime?.();
    const base =
      typeof liveTime === 'number' && !Number.isNaN(liveTime) ? liveTime : currentSeconds;
    const maxDur = durationSeconds > 0 ? durationSeconds : Number.MAX_SAFE_INTEGER;
    const target = Math.max(0, Math.min(maxDur, Math.floor(base + deltaSeconds)));
    setCurrentSeconds(target);
    ytPlayerRef.current?.seekTo?.(target, true);
    void persistProgressRef.current({ lastTimestampSeconds: target });
  }

  function handleSeekTo(seconds: number, topic?: VideoTopicTimestamp) {
    const target = Math.max(0, Math.floor(seconds));
    setCurrentSeconds(target);
    if (topic) setSelectedTopic(topic);
    ytPlayerRef.current?.seekTo?.(target, true);
    ytPlayerRef.current?.playVideo?.();
    void persistProgressRef.current({ lastTimestampSeconds: target });
  }

  function handleChangePlaybackRate(rate: number) {
    setPlaybackRate(rate);
    ytPlayerRef.current?.setPlaybackRate?.(rate);
  }

  async function askVideoTutor(questionText: string, mode: VideoTutorMode = 'standard') {
    setError(null);
    if (!accessToken) {
      setError('Please sign in to use the YouTube AI Tutor.');
      return;
    }
    if (!questionText.trim()) return;
    stopSpeaking();
    setAskingTutor(true);
    try {
      const res = await apiRequest<{
        message: VideoTutorChatMessage;
        progress: VideoLearningProgress;
      }>(`/videos/${encodeURIComponent(selectedVideo.videoId)}/tutor`, {
        method: 'POST',
        accessToken,
        body: JSON.stringify({
          timestampSeconds: currentSeconds,
          question: questionText.trim(),
          mode,
          selectedTopicTitle: selectedTopic?.title,
          ...(learnerNotes.trim() ? { learnerNotes: learnerNotes.trim() } : {}),
        }),
      });
      setLatestAnswer(res.message);
      queryClient.setQueryData(['video-progress', selectedVideo.videoId, user?.id], {
        progress: res.progress,
      });
      if (mode === 'standard') setQuestion('');
      if (autoSpeak) {
        speakText(res.message.content);
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to reach YouTube AI Tutor');
    } finally {
      setAskingTutor(false);
    }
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
      listeningPrompt: 'Listening... Ask your question about this video.',
      onInterim: (transcript) => setQuestion(transcript),
      onFinal: (transcript) => {
        setQuestion(transcript);
        void askVideoTutor(transcript, 'standard');
      },
      onStatus: setVoiceStatus,
      onListeningChange: setIsListening,
    });
  }

  const youtubeWatchUrl = `https://www.youtube.com/watch?v=${encodeURIComponent(selectedVideo.videoId)}&t=${Math.floor(currentSeconds)}s`;

  return (
    <PageSection
      title="Integrated YouTube AI Tutor"
      description="Watch YouTube lessons inside Focusly with Gemini topic timelines, timestamp-aware explanations, and voice interaction."
      stageTag="YouTube AI Tutor"
    >
      {!user && (
        <Alert tone="warning" title="Sign in required">
          <Link to="/login" className="font-semibold underline">
            Sign in
          </Link>{' '}
          to save playback progress, generate Gemini video timelines, and chat with the AI Tutor.
        </Alert>
      )}

      {error && <Alert tone="error">{error}</Alert>}

      {/* Main Split Workspace: Video Player (Left) & AI Tutor (Right) */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Left 8 cols on xl: Player + Timeline + Summary & Definitions */}
        <div className="space-y-5 lg:col-span-7 xl:col-span-8">
          <Card className="overflow-hidden">
            <div className="neu-tint-sky mx-5 mt-5 flex flex-wrap items-center justify-between gap-2 rounded-2xl px-5 py-3.5 shadow-[-3px_-3px_8px_rgba(255,255,255,0.85),4px_5px_12px_rgba(148,163,184,0.22)]">
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-wider">
                  {selectedVideo.channelTitle}
                </p>
                <h2 className="truncate text-base font-bold">{selectedVideo.title}</h2>
              </div>
              <div className="flex items-center gap-2">
                <Badge tone="brand">
                  <Clock className="mr-1 h-3 w-3" aria-hidden="true" />
                  {formatTimestamp(currentSeconds)}
                  {durationSeconds > 0 ? ` / ${formatTimestamp(durationSeconds)}` : ''}
                </Badge>
                {progress && progress.lastTimestampSeconds > 5 && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => handleSeekTo(progress.lastTimestampSeconds)}
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Resume {formatTimestamp(progress.lastTimestampSeconds)}</span>
                  </Button>
                )}
              </div>
            </div>

            <CardContent className="space-y-4 pt-4">
              {embedRestricted ? (
                <Alert tone="warning" title="YouTube Embedding Restricted">
                  The video owner has disabled embedded playback for this video. You can open it
                  directly on YouTube and still paste notes below for AI Tutor help.{' '}
                  <a
                    href={youtubeWatchUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-semibold underline"
                  >
                    <span>Open on YouTube</span>
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </Alert>
              ) : (
                <div className="aspect-video w-full min-h-[340px] sm:min-h-[420px] xl:min-h-[480px] overflow-hidden rounded-2xl border border-slate-200 bg-black shadow-inner [&_iframe]:h-full [&_iframe]:w-full">
                  <div ref={playerHostRef} className="h-full w-full" title={selectedVideo.title} />
                </div>
              )}

              {/* Player Controls: Play/Pause + Playback Speed */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={() =>
                      isPlaying
                        ? ytPlayerRef.current?.pauseVideo?.()
                        : ytPlayerRef.current?.playVideo?.()
                    }
                  >
                    {isPlaying ? (
                      <>
                        <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Pause</span>
                      </>
                    ) : (
                      <>
                        <Play className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Play</span>
                      </>
                    )}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => handleSeekBy(-10)}
                  >
                    -10s
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => handleSeekBy(10)}
                  >
                    +10s
                  </Button>
                  <span className="text-xs font-semibold text-[#64748B]">Speed:</span>
                  {PLAYBACK_RATES.map((rate) => (
                    <button
                      key={rate}
                      type="button"
                      onClick={() => handleChangePlaybackRate(rate)}
                      className={`rounded-xl px-2.5 py-1 text-xs font-semibold transition-all ${
                        playbackRate === rate ? 'neu-option-active' : 'neu-option'
                      }`}
                    >
                      {rate}x
                    </button>
                  ))}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {!isPlaying && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => setShowWhiteboard(true)}
                    >
                      <PenTool className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Whiteboard at {formatTimestamp(currentSeconds)}</span>
                    </Button>
                  )}
                  <Button
                    type="button"
                    size="sm"
                    variant="primary"
                    onClick={() =>
                      askVideoTutor(
                        `Explain what is being taught right now at ${formatTimestamp(currentSeconds)}.`,
                        'explain_current_moment',
                      )
                    }
                    disabled={askingTutor}
                    className="!bg-[linear-gradient(135deg,#4285F4_0%,#EA4335_35%,#FBBC05_68%,#34A853_100%)] !text-white !border-white/70 [text-shadow:0_1px_2px_rgba(0,0,0,0.45)] shadow-[0_0_18px_rgba(66,133,244,0.5),0_0_26px_rgba(52,168,83,0.32),0_4px_12px_rgba(234,67,53,0.28)] hover:brightness-105 hover:shadow-[0_0_24px_rgba(66,133,244,0.7),0_0_32px_rgba(251,188,5,0.45)]"
                  >
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Explain Current Moment</span>
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {(summaryQuery.isLoading || (analysis && analysis.transcriptAvailable)) && (
            <Card className="overflow-hidden">
              <div className="neu-tint-sky mx-5 mt-5 flex flex-wrap items-center justify-between gap-2 rounded-2xl px-5 py-3.5 shadow-[-3px_-3px_8px_rgba(255,255,255,0.85),4px_5px_12px_rgba(148,163,184,0.22)]">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider">
                    Local AI · Gemma 3 4B
                  </p>
                  <h3 className="text-base font-bold">Automatic Deep Video Summary</h3>
                </div>
                {analysis?.cached && <Badge tone="success">Cached</Badge>}
              </div>

              <CardContent className="space-y-4 pt-4">
                {summaryQuery.isLoading ? (
                  <p className="text-sm text-[#64748B]">
                    Analyzing full video with local Gemma 3 4B model...
                  </p>
                ) : analysis ? (
                  <>
                    {(analysis.overview || analysis.summary) && (
                      <div className="tactile-surface rounded-2xl p-4">
                        <p className="text-xs font-bold uppercase tracking-wide text-[#64748B]">
                          Full Video Overview
                        </p>
                        <p className="mt-1.5 text-sm leading-relaxed text-[#18212F]">
                          {analysis.overview || analysis.summary}
                        </p>
                      </div>
                    )}

                    {analysis.topics.length > 0 && (
                      <div className="space-y-2">
                        <p className="text-xs font-bold uppercase tracking-wide text-[#64748B]">
                          Timestamped Breakdown (Click to Jump)
                        </p>
                        <div className="space-y-2">
                          {analysis.topics.map((topic) => {
                            const rangeLabel =
                              topic.endSeconds !== undefined
                                ? `${topic.timestampLabel} - ${formatTimestamp(topic.endSeconds)}`
                                : topic.timestampLabel;
                            const isSelected = selectedTopic?.id === topic.id;
                            return (
                              <button
                                key={topic.id}
                                type="button"
                                onClick={() => handleSeekTo(topic.startSeconds, topic)}
                                className={`flex w-full items-start gap-3 rounded-2xl p-3 text-left text-xs transition-all ${
                                  isSelected ? 'neu-option-active' : 'tactile-surface'
                                }`}
                              >
                                <Badge tone="brand">{rangeLabel}</Badge>
                                <div className="min-w-0 flex-1">
                                  <p className="font-bold text-[#18212F]">{topic.title}</p>
                                  <p className="mt-0.5 text-[#3F4B5E]">{topic.description}</p>
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </>
                ) : null}
              </CardContent>
            </Card>
          )}
        </div>

        {/* Right 4 cols on xl: Integrated YouTube AI Tutor Chat */}
        <div className="lg:col-span-5 xl:col-span-4">
          <Card className="sticky top-6 flex flex-col overflow-hidden">
            <div className="neu-tint-lavender mx-5 mt-5 flex flex-wrap items-center justify-between gap-2 rounded-2xl px-5 py-3.5 shadow-[-3px_-3px_8px_rgba(255,255,255,0.85),4px_5px_12px_rgba(148,163,184,0.22)]">
              <div className="flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-[#5B21B6]" aria-hidden="true" />
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider">
                    Local AI · Gemma 3 4B
                  </p>
                  <h3 className="text-base font-bold">YouTube AI Tutor</h3>
                </div>
              </div>
              <Button
                type="button"
                size="sm"
                variant={autoSpeak ? 'secondary' : 'outline'}
                onClick={() => {
                  if (autoSpeak) stopSpeaking();
                  setAutoSpeak((p) => !p);
                }}
              >
                {autoSpeak ? (
                  <>
                    <Volume2 className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                    <span>Voice: On</span>
                  </>
                ) : (
                  <>
                    <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Voice: Off</span>
                  </>
                )}
              </Button>
            </div>

            <CardContent className="space-y-4 pt-4">
              {/* Active Context Pills */}
              <div className="flex flex-wrap gap-1.5 text-xs">
                <Badge tone="brand">Timestamp: {formatTimestamp(currentSeconds)}</Badge>
                {selectedTopic && <Badge tone="success">Topic: {selectedTopic.title}</Badge>}
              </div>

              {/* Quick Action Prompts */}
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={askingTutor}
                  onClick={() =>
                    askVideoTutor(
                      `Explain what is happening at ${formatTimestamp(currentSeconds)}.`,
                      'explain_current_moment',
                    )
                  }
                >
                  Explain Current Moment
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={askingTutor}
                  onClick={() =>
                    askVideoTutor(
                      `Give me a simpler explanation of ${selectedTopic?.title ?? 'this section'} at ${formatTimestamp(currentSeconds)}.`,
                      'simpler',
                    )
                  }
                >
                  Simpler Explanation
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={askingTutor}
                  onClick={() =>
                    askVideoTutor(
                      `Give me a real-world example for ${selectedTopic?.title ?? 'this concept'} at ${formatTimestamp(currentSeconds)}.`,
                      'real_world',
                    )
                  }
                >
                  Real-World Example
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={showWhiteboard ? 'secondary' : 'primary'}
                  aria-pressed={showWhiteboard}
                  onClick={() => setShowWhiteboard((prev) => !prev)}
                  className={
                    showWhiteboard
                      ? 'ring-2 ring-[#4285F4] shadow-[0_0_20px_rgba(66,133,244,0.55),0_0_24px_rgba(52,168,83,0.35)]'
                      : '!bg-[linear-gradient(135deg,#4285F4_0%,#EA4335_35%,#FBBC05_68%,#34A853_100%)] !text-white !border-white/70 [text-shadow:0_1px_2px_rgba(0,0,0,0.45)] shadow-[0_0_18px_rgba(66,133,244,0.5),0_0_26px_rgba(52,168,83,0.32),0_4px_12px_rgba(234,67,53,0.28)] hover:brightness-105 hover:shadow-[0_0_24px_rgba(66,133,244,0.7),0_0_32px_rgba(251,188,5,0.45)]'
                  }
                >
                  <PenTool className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{showWhiteboard ? 'Hide Whiteboard' : 'AI Whiteboard'}</span>
                </Button>
              </div>

              {/* Latest Local AI Response */}
              {latestAnswer && (
                <div className="tactile-surface rounded-2xl p-3.5 text-xs text-[#18212F]">
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <span className="font-bold text-[#5B21B6]">
                      Gemma 3 4B · @ {latestAnswer.timestampLabel}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        isSpeaking ? stopSpeaking() : speakText(latestAnswer.content)
                      }
                      className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold text-[#2563EB] hover:bg-blue-50"
                    >
                      {isSpeaking ? (
                        <>
                          <Square className="h-3 w-3" aria-hidden="true" />
                          <span>Stop</span>
                        </>
                      ) : (
                        <>
                          <Volume2 className="h-3 w-3" aria-hidden="true" />
                          <span>Listen</span>
                        </>
                      )}
                    </button>
                  </div>
                  <FormattedAiText text={latestAnswer.content} />
                </div>
              )}

              {/* Optional Learner Notes (helpful when video has no transcript) */}
              <Input
                label="Optional Notes (used if video has no transcript)"
                value={learnerNotes}
                onChange={(e) => setLearnerNotes(e.target.value)}
                placeholder="Paste a slide title or brief note..."
              />

              {/* Text & Voice Question Form */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void askVideoTutor(question, 'standard');
                }}
                className="space-y-2.5"
              >
                <Input
                  label="Ask about this video or timestamp"
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  placeholder={`Ask about ${formatTimestamp(currentSeconds)}...`}
                />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant={isListening ? 'secondary' : 'outline'}
                    onClick={handleToggleVoiceInput}
                    disabled={askingTutor}
                  >
                    {isListening ? (
                      <>
                        <MicOff className="h-3.5 w-3.5 text-red-500" aria-hidden="true" />
                        <span>Stop</span>
                      </>
                    ) : (
                      <>
                        <Mic className="h-3.5 w-3.5 text-[#2563EB]" aria-hidden="true" />
                        <span>Voice Ask</span>
                      </>
                    )}
                  </Button>
                  <Button type="submit" size="sm" disabled={askingTutor || !question.trim()}>
                    <Send className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{askingTutor ? 'Thinking...' : 'Ask AI Tutor'}</span>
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
        </div>
      </div>

      {showWhiteboard && (
        <Card>
          <CardContent className="pt-5">
            <WhiteboardEmbed
              contextHint={`Explain visually: "${selectedTopic?.title ?? selectedVideo.title}" at ${formatTimestamp(currentSeconds)}${question.trim() ? ` — ${question.trim()}` : ''}`}
              minHeightClass="h-[720px]"
              onClose={() => setShowWhiteboard(false)}
            />
          </CardContent>
        </Card>
      )}
    </PageSection>
  );
}
