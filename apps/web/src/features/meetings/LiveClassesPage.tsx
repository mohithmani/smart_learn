import type { MeetingProvider, MeetingRecord } from '@focusly/shared';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Room, RoomEvent, Track } from 'livekit-client';
import {
  Camera,
  CameraOff,
  Circle,
  Download,
  Mic,
  MicOff,
  MonitorUp,
  PhoneOff,
  Save,
  Sparkles,
  Square,
  Trash2,
  Users,
  Video,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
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
  Input,
  Select,
} from '../../components/ui/index.js';
import { ApiError, apiRequest } from '../../lib/apiClient.js';
import { useAuthStore } from '../../lib/authStore.js';
import { AiTutorPage } from '../tutor/AiTutorPage.js';

interface SavedLiveRecording {
  id: string;
  kind: 'audio' | 'video';
  title: string;
  createdAt: string;
  mimeType: string;
  dataUrl: string;
}

interface PendingLiveRecording {
  kind: 'audio' | 'video';
  blob: Blob;
  previewUrl: string;
  mimeType: string;
  title: string;
  createdAt: string;
}

interface AiChunkSummaryItem {
  chunkIndex: number;
  windowLabel: string;
  chunkSummary: string;
  keyPoints: string[];
  rollingSummary: string;
  provider: string;
}

const AI_SUMMARY_INTERVAL_SECONDS = 120;

function loadSavedRecordings(storageKey: string): SavedLiveRecording[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as SavedLiveRecording[]) : [];
  } catch {
    return [];
  }
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Failed to encode recording.'));
      }
    };
    reader.onerror = () => reject(new Error('Failed to read recording blob.'));
    reader.readAsDataURL(blob);
  });
}

export function LiveClassesPage() {
  const { accessToken, user } = useAuthStore();
  const queryClient = useQueryClient();

  const [title, setTitle] = useState('');
  const [provider, setProvider] = useState<MeetingProvider>('livekit');
  const [scheduledAt, setScheduledAt] = useState('2026-12-22T15:00');
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [joiningMeetingId, setJoiningMeetingId] = useState<string | null>(null);
  const [activeRoomInfo, setActiveRoomInfo] = useState<{
    meetingId: string;
    title: string;
    roomName: string;
    serverUrl: string;
    screenSharingAllowed: boolean;
  } | null>(null);
  const [micEnabled, setMicEnabled] = useState(false);
  const [camEnabled, setCamEnabled] = useState(false);
  const [screenSharing, setScreenSharing] = useState(false);
  const [participants, setParticipants] = useState<string[]>([]);
  const [recordingKind, setRecordingKind] = useState<'audio' | 'video' | null>(null);
  const [pendingRecording, setPendingRecording] = useState<PendingLiveRecording | null>(null);
  const storageKey = `focusly_live_recordings_${user?.id ?? 'guest'}`;
  const [savedRecordings, setSavedRecordings] = useState<SavedLiveRecording[]>(() =>
    loadSavedRecordings(storageKey),
  );
  const [aiSummaryListening, setAiSummaryListening] = useState(false);
  const [aiSecondsLeft, setAiSecondsLeft] = useState(AI_SUMMARY_INTERVAL_SECONDS);
  const [aiChunkBufferPreview, setAiChunkBufferPreview] = useState('');
  const [summarizingChunk, setSummarizingChunk] = useState(false);
  const [aiChunkSummaries, setAiChunkSummaries] = useState<AiChunkSummaryItem[]>([]);

  const roomRef = useRef<Room | null>(null);
  const videoStageRef = useRef<HTMLDivElement | null>(null);
  const audioHostRef = useRef<HTMLDivElement | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const recordingStreamsRef = useRef<MediaStream[]>([]);
  const recordingAudioCtxRef = useRef<AudioContext | null>(null);
  const aiRecognitionRef = useRef<{ stop: () => void } | null>(null);
  const aiShouldListenRef = useRef(false);
  const aiChunkBufferRef = useRef('');
  const aiChunkIndexRef = useRef(1);
  const aiRollingSummaryRef = useRef('');

  useEffect(() => {
    setSavedRecordings(loadSavedRecordings(storageKey));
  }, [storageKey]);

  const canSchedule =
    user?.roles.some((r) => r === 'instructor' || r === 'mentor' || r === 'admin') ?? false;

  const meetingsQuery = useQuery({
    queryKey: ['meetings', user?.id],
    queryFn: () => apiRequest<{ meetings: MeetingRecord[] }>('/meetings', { accessToken }),
    enabled: Boolean(user && accessToken),
  });

  async function handleSchedule(e: FormEvent) {
    e.preventDefault();
    setNotice(null);
    setError(null);
    if (!accessToken) return;
    try {
      await apiRequest('/meetings', {
        method: 'POST',
        accessToken,
        body: JSON.stringify({
          title,
          provider,
          scheduledAt: new Date(scheduledAt).toISOString(),
        }),
      });
      setTitle('');
      setNotice('Live session scheduled.');
      await queryClient.invalidateQueries({ queryKey: ['meetings'] });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to schedule session');
    }
  }

  const syncParticipants = useCallback((room: Room) => {
    const names: string[] = [
      `${room.localParticipant.name || room.localParticipant.identity || 'You'} (You)`,
    ];
    room.remoteParticipants.forEach((p) => {
      names.push(p.name || p.identity || p.sid);
    });
    setParticipants(names);
  }, []);

  const attachMediaElement = useCallback((track: Track, label: string, trackKey: string) => {
    const el = track.attach();
    el.dataset.trackKey = trackKey;
    if (track.kind === Track.Kind.Audio) {
      audioHostRef.current?.appendChild(el);
      return;
    }
    const stage = videoStageRef.current;
    if (!stage) return;
    const existing = stage.querySelector(`[data-tile-key="${CSS.escape(trackKey)}"]`);
    if (existing) existing.remove();

    const wrapper = document.createElement('div');
    wrapper.dataset.tileKey = trackKey;
    wrapper.className =
      'relative aspect-video w-full min-h-[340px] sm:min-h-[420px] xl:min-h-[480px] overflow-hidden rounded-2xl border border-slate-700 bg-black shadow-inner';
    if (el instanceof HTMLVideoElement) {
      el.className = label.includes('Screen')
        ? 'h-full w-full object-contain'
        : 'h-full w-full object-cover';
      el.playsInline = true;
      el.autoplay = true;
    }
    const caption = document.createElement('span');
    caption.className =
      'absolute bottom-2 left-2 rounded-full bg-black/70 px-2.5 py-0.5 text-[11px] font-semibold text-white';
    caption.textContent = label;
    wrapper.appendChild(el);
    wrapper.appendChild(caption);
    stage.appendChild(wrapper);
  }, []);

  const detachMediaElement = useCallback((track: Track, trackKey: string) => {
    track.detach().forEach((el) => el.remove());
    const existing = videoStageRef.current?.querySelector(
      `[data-tile-key="${CSS.escape(trackKey)}"]`,
    );
    existing?.remove();
  }, []);

  const cleanupRecordingStreams = useCallback(() => {
    recordingStreamsRef.current.forEach((stream) => {
      stream.getTracks().forEach((track) => track.stop());
    });
    recordingStreamsRef.current = [];
    if (recordingAudioCtxRef.current) {
      void recordingAudioCtxRef.current.close();
      recordingAudioCtxRef.current = null;
    }
  }, []);

  const stopSessionRecording = useCallback(() => {
    const recorder = mediaRecorderRef.current;
    if (recorder && recorder.state !== 'inactive') {
      recorder.stop();
    } else {
      cleanupRecordingStreams();
      setRecordingKind(null);
    }
  }, [cleanupRecordingStreams]);

  const flushAiSummaryChunk = useCallback(async () => {
    const text = aiChunkBufferRef.current.trim();
    if (!text || !accessToken || !activeRoomInfo) {
      setAiSecondsLeft(AI_SUMMARY_INTERVAL_SECONDS);
      return;
    }

    // Clear the 2-minute buffer immediately so the next window starts fresh
    aiChunkBufferRef.current = '';
    setAiChunkBufferPreview('');
    const currentIndex = aiChunkIndexRef.current;
    aiChunkIndexRef.current += 1;
    setAiSecondsLeft(AI_SUMMARY_INTERVAL_SECONDS);
    setSummarizingChunk(true);

    try {
      const res = await apiRequest<AiChunkSummaryItem>(
        `/meetings/${activeRoomInfo.meetingId}/summarize-chunk`,
        {
          method: 'POST',
          accessToken,
          body: JSON.stringify({
            chunkIndex: currentIndex,
            transcriptText: text,
            previousSummary: aiRollingSummaryRef.current || undefined,
            sessionTitle: activeRoomInfo.title,
          }),
        },
      );
      aiRollingSummaryRef.current = res.rollingSummary;
      setAiChunkSummaries((prev) => [...prev, res]);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to summarize 2-minute audio chunk.');
    } finally {
      setSummarizingChunk(false);
    }
  }, [accessToken, activeRoomInfo]);

  const stopAiListeningAndSummarize = useCallback(async () => {
    aiShouldListenRef.current = false;
    setAiSummaryListening(false);
    aiRecognitionRef.current?.stop();
    aiRecognitionRef.current = null;
    await flushAiSummaryChunk();
  }, [flushAiSummaryChunk]);

  function handleToggleAiRecordAndSummary() {
    if (aiSummaryListening) {
      void stopAiListeningAndSummarize();
      return;
    }

    setError(null);
    const SpeechRecognitionCtor =
      typeof window !== 'undefined'
        ? ((window as unknown as Record<string, unknown>).SpeechRecognition ??
          (window as unknown as Record<string, unknown>).webkitSpeechRecognition)
        : undefined;

    if (typeof SpeechRecognitionCtor !== 'function') {
      setError(
        'Live speech recognition is not supported in this browser. Please use Chrome or Edge for AI Record & Summary.',
      );
      return;
    }

    type ContinuousRecognition = {
      lang: string;
      continuous: boolean;
      interimResults: boolean;
      onresult:
        | ((event: {
            resultIndex: number;
            results: ArrayLike<{ isFinal?: boolean; 0?: { transcript?: string } }>;
          }) => void)
        | null;
      onerror: ((event: { error?: string }) => void) | null;
      onend: (() => void) | null;
      start: () => void;
      stop: () => void;
    };

    const startListener = () => {
      const rec = new (SpeechRecognitionCtor as new () => ContinuousRecognition)();
      rec.lang = 'en-US';
      rec.continuous = true;
      rec.interimResults = true;
      aiRecognitionRef.current = rec;

      rec.onresult = (event) => {
        let finalAdded = '';
        let interimText = '';
        for (let i = event.resultIndex ?? 0; i < event.results.length; i += 1) {
          const item = event.results[i];
          const text = item?.[0]?.transcript ?? '';
          if (item?.isFinal !== false) {
            finalAdded += `${text} `;
          } else {
            interimText += `${text} `;
          }
        }
        if (finalAdded.trim()) {
          aiChunkBufferRef.current = `${aiChunkBufferRef.current} ${finalAdded}`.trim();
        }
        setAiChunkBufferPreview(
          `${aiChunkBufferRef.current}${interimText ? ` ${interimText.trim()}` : ''}`.trim(),
        );
      };

      rec.onerror = (event) => {
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          aiShouldListenRef.current = false;
          setAiSummaryListening(false);
          setError('Microphone permission denied for AI Record & Summary.');
        }
      };

      rec.onend = () => {
        // Keep listening across browser silence pauses while AI Record & Summary is active
        if (aiShouldListenRef.current) {
          try {
            rec.start();
          } catch {
            aiShouldListenRef.current = false;
            setAiSummaryListening(false);
          }
        }
      };

      rec.start();
    };

    try {
      aiShouldListenRef.current = true;
      setAiSummaryListening(true);
      setAiSecondsLeft(AI_SUMMARY_INTERVAL_SECONDS);
      startListener();
      setNotice(
        'AI Record & Summary active: listening in 2-minute windows to keep local Gemma 3 4B context small.',
      );
    } catch {
      aiShouldListenRef.current = false;
      setAiSummaryListening(false);
      setError('Unable to start AI speech listener. Check microphone permissions.');
    }
  }

  // 2-minute rolling countdown + automatic chunk summarization
  useEffect(() => {
    if (!aiSummaryListening) return;
    const timer = window.setInterval(() => {
      setAiSecondsLeft((prev) => {
        if (prev <= 1) {
          void flushAiSummaryChunk();
          return AI_SUMMARY_INTERVAL_SECONDS;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [aiSummaryListening, flushAiSummaryChunk]);

  const handleLeaveRoom = useCallback(async () => {
    await stopAiListeningAndSummarize();
    stopSessionRecording();
    const room = roomRef.current;
    roomRef.current = null;
    if (room) {
      await room.disconnect();
    }
    if (videoStageRef.current) videoStageRef.current.innerHTML = '';
    if (audioHostRef.current) audioHostRef.current.innerHTML = '';
    setActiveRoomInfo(null);
    setMicEnabled(false);
    setCamEnabled(false);
    setScreenSharing(false);
    setParticipants([]);
  }, [stopAiListeningAndSummarize, stopSessionRecording]);

  useEffect(() => {
    return () => {
      aiShouldListenRef.current = false;
      aiRecognitionRef.current?.stop();
      stopSessionRecording();
      void roomRef.current?.disconnect();
    };
  }, [stopSessionRecording]);

  async function startSessionRecording(kind: 'audio' | 'video') {
    if (recordingKind) {
      stopSessionRecording();
      return;
    }
    setError(null);
    setNotice(null);

    if (typeof MediaRecorder === 'undefined' || !navigator.mediaDevices) {
      setError('Session recording is not supported in this browser.');
      return;
    }

    try {
      const streamsToClean: MediaStream[] = [];
      let combinedStream: MediaStream;

      if (kind === 'audio') {
        const micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
        streamsToClean.push(micStream);

        const audioCtx = new AudioContext();
        recordingAudioCtxRef.current = audioCtx;
        const dest = audioCtx.createMediaStreamDestination();
        audioCtx.createMediaStreamSource(micStream).connect(dest);

        // Mix any remote participants' audio tracks so full session audio is recorded
        roomRef.current?.remoteParticipants.forEach((p) => {
          p.audioTrackPublications.forEach((pub) => {
            if (pub.track?.mediaStreamTrack) {
              const remoteStream = new MediaStream([pub.track.mediaStreamTrack]);
              audioCtx.createMediaStreamSource(remoteStream).connect(dest);
            }
          });
        });

        combinedStream = dest.stream;
      } else {
        const displayStream = await navigator.mediaDevices.getDisplayMedia({
          video: true,
          audio: true,
        });
        streamsToClean.push(displayStream);

        const tracks: MediaStreamTrack[] = [...displayStream.getVideoTracks()];
        const audioCtx = new AudioContext();
        recordingAudioCtxRef.current = audioCtx;
        const dest = audioCtx.createMediaStreamDestination();

        if (displayStream.getAudioTracks().length > 0) {
          audioCtx.createMediaStreamSource(displayStream).connect(dest);
        }
        try {
          const micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
          streamsToClean.push(micStream);
          audioCtx.createMediaStreamSource(micStream).connect(dest);
        } catch {
          // Continue with display audio even if mic permission is declined
        }
        tracks.push(...dest.stream.getAudioTracks());
        combinedStream = new MediaStream(tracks);

        // If user clicks browser's native "Stop sharing" bar, stop recording cleanly
        const firstVideo = displayStream.getVideoTracks()[0];
        if (firstVideo) {
          firstVideo.onended = () => {
            stopSessionRecording();
          };
        }
      }

      recordingStreamsRef.current = streamsToClean;
      recordedChunksRef.current = [];

      const mimeType =
        kind === 'audio'
          ? MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
            ? 'audio/webm;codecs=opus'
            : 'audio/webm'
          : MediaRecorder.isTypeSupported('video/webm;codecs=vp9,opus')
            ? 'video/webm;codecs=vp9,opus'
            : 'video/webm';

      const recorder = new MediaRecorder(combinedStream, { mimeType });
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          recordedChunksRef.current.push(event.data);
        }
      };

      recorder.onstop = () => {
        cleanupRecordingStreams();
        setRecordingKind(null);
        const blob = new Blob(recordedChunksRef.current, { type: mimeType });
        recordedChunksRef.current = [];
        if (blob.size === 0) return;
        const previewUrl = URL.createObjectURL(blob);
        setPendingRecording((prev) => {
          if (prev?.previewUrl) URL.revokeObjectURL(prev.previewUrl);
          return {
            kind,
            blob,
            previewUrl,
            mimeType,
            title: `${activeRoomInfo?.title ?? 'Live Session'} (${kind === 'audio' ? 'Full Audio' : 'Full Session'})`,
            createdAt: new Date().toISOString(),
          };
        });
      };

      recorder.start(1000);
      setRecordingKind(kind);
      setNotice(
        kind === 'audio'
          ? 'Recording full session audio... Click Stop Audio Recording when finished.'
          : 'Recording full session... Click Stop Session Recording when finished.',
      );
    } catch {
      cleanupRecordingStreams();
      setRecordingKind(null);
      setError('Unable to start recording. Please allow microphone/screen capture permissions.');
    }
  }

  async function handleSavePendingRecording() {
    if (!pendingRecording) return;
    setError(null);
    try {
      const dataUrl = await blobToDataUrl(pendingRecording.blob);
      const item: SavedLiveRecording = {
        id: `rec-${Date.now()}`,
        kind: pendingRecording.kind,
        title: pendingRecording.title,
        createdAt: pendingRecording.createdAt,
        mimeType: pendingRecording.mimeType,
        dataUrl,
      };
      const next = [item, ...savedRecordings];
      window.localStorage.setItem(storageKey, JSON.stringify(next));
      setSavedRecordings(next);
      URL.revokeObjectURL(pendingRecording.previewUrl);
      setPendingRecording(null);
      setNotice('Recording saved to your browser local storage.');
    } catch {
      // Fallback download if recording exceeds ~5MB localStorage browser quota
      const a = document.createElement('a');
      a.href = pendingRecording.previewUrl;
      a.download = `${pendingRecording.title.replace(/[^\w-]+/g, '_')}.webm`;
      a.click();
      setError(
        'Recording was too large for browser localStorage (~5 MB limit), so it was downloaded to your device instead.',
      );
    }
  }

  function handleDiscardPendingRecording() {
    if (!pendingRecording) return;
    URL.revokeObjectURL(pendingRecording.previewUrl);
    setPendingRecording(null);
    setNotice('Recording discarded.');
  }

  function handleDeleteSavedRecording(id: string) {
    const next = savedRecordings.filter((r) => r.id !== id);
    window.localStorage.setItem(storageKey, JSON.stringify(next));
    setSavedRecordings(next);
  }

  async function handleJoinLiveKit(mtg: MeetingRecord) {
    setNotice(null);
    setError(null);
    if (!accessToken) return;
    setJoiningMeetingId(mtg.id);
    try {
      const res = await apiRequest<{
        token: string;
        roomName: string;
        serverUrl: string;
        waitingRoomEnabled: boolean;
      }>(`/meetings/${mtg.id}/join-token`, {
        method: 'POST',
        accessToken,
        body: JSON.stringify({ recordingConsent: true }),
      });

      await handleLeaveRoom();

      const room = new Room({ adaptiveStream: true, dynacast: true });
      roomRef.current = room;

      room.on(RoomEvent.TrackSubscribed, (track, pub, participant) => {
        const key = `${participant.sid}-${pub.trackSid}`;
        const label =
          pub.source === Track.Source.ScreenShare
            ? `${participant.name || participant.identity} (Screen)`
            : participant.name || participant.identity;
        attachMediaElement(track, label, key);
      });

      room.on(RoomEvent.TrackUnsubscribed, (track, pub, participant) => {
        detachMediaElement(track, `${participant.sid}-${pub.trackSid}`);
      });

      room.on(RoomEvent.LocalTrackPublished, (pub) => {
        if (!pub.track) return;
        const key = `local-${pub.trackSid}`;
        const label =
          pub.source === Track.Source.ScreenShare ? 'Your Screen Share' : 'You (Camera)';
        attachMediaElement(pub.track, label, key);
      });

      room.on(RoomEvent.LocalTrackUnpublished, (pub) => {
        if (pub.track) {
          detachMediaElement(pub.track, `local-${pub.trackSid}`);
        }
        if (pub.source === Track.Source.ScreenShare) {
          setScreenSharing(false);
        }
      });

      room.on(RoomEvent.ParticipantConnected, () => syncParticipants(room));
      room.on(RoomEvent.ParticipantDisconnected, () => syncParticipants(room));
      room.on(RoomEvent.Disconnected, () => {
        void handleLeaveRoom();
      });

      await room.connect(res.serverUrl, res.token);
      setActiveRoomInfo({
        meetingId: mtg.id,
        title: mtg.title,
        roomName: res.roomName,
        serverUrl: res.serverUrl,
        screenSharingAllowed: mtg.screenSharingAllowed,
      });
      syncParticipants(room);
      setNotice(
        `Connected to LiveKit room "${res.roomName}" on ${res.serverUrl} (waiting room: ${res.waitingRoomEnabled}).`,
      );
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to join LiveKit room');
    } finally {
      setJoiningMeetingId(null);
    }
  }

  async function handleToggleMic() {
    const room = roomRef.current;
    if (!room) return;
    setError(null);
    try {
      const next = !micEnabled;
      await room.localParticipant.setMicrophoneEnabled(next);
      setMicEnabled(next);
    } catch {
      setError('Unable to access microphone. Check browser permissions.');
    }
  }

  async function handleToggleCamera() {
    const room = roomRef.current;
    if (!room) return;
    setError(null);
    try {
      const next = !camEnabled;
      await room.localParticipant.setCameraEnabled(next);
      setCamEnabled(next);
    } catch {
      setError('Unable to access camera. Check browser permissions.');
    }
  }

  async function handleToggleScreenShare() {
    const room = roomRef.current;
    if (!room) return;
    setError(null);
    try {
      const next = !screenSharing;
      await room.localParticipant.setScreenShareEnabled(next, { audio: true });
      setScreenSharing(next);
    } catch {
      setScreenSharing(false);
      setError('Screen sharing was cancelled or blocked by your browser.');
    }
  }

  const meetings = meetingsQuery.data?.meetings ?? [];

  return (
    <PageSection
      title="Live Classes & Mentoring"
      description="Native Focusly rooms via LiveKit/WebRTC and scheduled Google Meet spaces with explicit recording consent."
      stageTag="Step 17 (Release 3)"
    >
      {!user && (
        <Alert tone="warning" title="Sign in required">
          <Link to="/login" className="font-semibold underline">
            Sign in
          </Link>{' '}
          to view scheduled live classes or join a LiveKit room.
        </Alert>
      )}

      <Alert tone="info" title="Meeting Provider Separation">
        LiveKit powers Focusly-owned in-app video rooms (waiting room, host controls, screen share).
        Google Meet REST API creates external Meet spaces/join links; Focusly-inside-Meet requires a
        separate Google Meet Add-on.
      </Alert>

      {notice && <Alert tone="success">{notice}</Alert>}
      {error && <Alert tone="error">{error}</Alert>}

      {canSchedule && (
        <Card>
          <CardHeader>
            <CardTitle>Schedule a Live Session</CardTitle>
            <CardDescription>Available to instructors, mentors, and admins</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSchedule} className="grid gap-4 sm:grid-cols-3">
              <Input
                label="Session Title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
              <Select
                label="Provider"
                value={provider}
                onChange={(e) => setProvider(e.target.value as MeetingProvider)}
                options={[
                  { value: 'livekit', label: 'LiveKit (Native Focusly UI)' },
                  { value: 'google_meet', label: 'Google Meet (Join Link)' },
                ]}
              />
              <Input
                label="Date & Time"
                type="datetime-local"
                value={scheduledAt}
                onChange={(e) => setScheduledAt(e.target.value)}
                required
              />
              <div className="sm:col-span-3 flex justify-end">
                <Button type="submit">Schedule Session</Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {activeRoomInfo && (
        <Card className="overflow-hidden">
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle>Live Classroom: {activeRoomInfo.title}</CardTitle>
                <CardDescription>
                  Room: {activeRoomInfo.roomName} &middot; Connected via LiveKit
                </CardDescription>
              </div>
              <Badge tone="success">
                <Users className="mr-1 h-3 w-3 inline" aria-hidden="true" />
                {participants.length} in room
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div
              ref={videoStageRef}
              className="grid grid-cols-1 gap-4 min-h-[340px] sm:min-h-[420px] xl:min-h-[480px] rounded-2xl border border-slate-200 bg-slate-900/95 p-3"
            />
            <div ref={audioHostRef} className="hidden" />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant={micEnabled ? 'secondary' : 'outline'}
                  onClick={handleToggleMic}
                >
                  {micEnabled ? (
                    <>
                      <Mic className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Mute Mic</span>
                    </>
                  ) : (
                    <>
                      <MicOff className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Unmute Mic</span>
                    </>
                  )}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={camEnabled ? 'secondary' : 'outline'}
                  onClick={handleToggleCamera}
                >
                  {camEnabled ? (
                    <>
                      <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Stop Camera</span>
                    </>
                  ) : (
                    <>
                      <CameraOff className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Start Camera</span>
                    </>
                  )}
                </Button>
                {activeRoomInfo.screenSharingAllowed && (
                  <Button
                    type="button"
                    size="sm"
                    variant={screenSharing ? 'secondary' : 'primary'}
                    onClick={handleToggleScreenShare}
                  >
                    <MonitorUp className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{screenSharing ? 'Stop Sharing' : 'Share Screen'}</span>
                  </Button>
                )}
                <Button
                  type="button"
                  size="sm"
                  variant={recordingKind === 'audio' ? 'secondary' : 'primary'}
                  disabled={recordingKind === 'video'}
                  onClick={() => void startSessionRecording('audio')}
                  className={
                    recordingKind === 'audio'
                      ? 'ring-2 ring-[#EF4135] shadow-[0_0_20px_rgba(0,85,164,0.6),0_0_28px_rgba(239,65,53,0.5)]'
                      : '!bg-[linear-gradient(90deg,#0055A4_0%,#2563EB_24%,#FFFFFF_50%,#F87171_76%,#EF4135_100%)] !text-white !border-white/80 [text-shadow:0_1px_3px_rgba(15,23,42,0.9),0_0_8px_rgba(15,23,42,0.6)] shadow-[0_0_18px_rgba(0,85,164,0.55),0_0_26px_rgba(239,65,53,0.45),0_0_12px_rgba(255,255,255,0.55)] hover:brightness-105'
                  }
                >
                  {recordingKind === 'audio' ? (
                    <>
                      <Square className="h-3.5 w-3.5 text-[#EF4135]" aria-hidden="true" />
                      <span>Stop Audio Recording</span>
                    </>
                  ) : (
                    <>
                      <Circle className="h-3.5 w-3.5 text-white" aria-hidden="true" />
                      <span>Record Full Session Audio</span>
                    </>
                  )}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={recordingKind === 'video' ? 'secondary' : 'primary'}
                  disabled={recordingKind === 'audio'}
                  onClick={() => void startSessionRecording('video')}
                  className={
                    recordingKind === 'video'
                      ? 'ring-2 ring-[#EF4135] shadow-[0_0_20px_rgba(0,85,164,0.6),0_0_28px_rgba(239,65,53,0.5)]'
                      : '!bg-[linear-gradient(90deg,#0055A4_0%,#2563EB_24%,#FFFFFF_50%,#F87171_76%,#EF4135_100%)] !text-white !border-white/80 [text-shadow:0_1px_3px_rgba(15,23,42,0.9),0_0_8px_rgba(15,23,42,0.6)] shadow-[0_0_18px_rgba(0,85,164,0.55),0_0_26px_rgba(239,65,53,0.45),0_0_12px_rgba(255,255,255,0.55)] hover:brightness-105'
                  }
                >
                  {recordingKind === 'video' ? (
                    <>
                      <Square className="h-3.5 w-3.5 text-[#EF4135]" aria-hidden="true" />
                      <span>Stop Session Recording</span>
                    </>
                  ) : (
                    <>
                      <Video className="h-3.5 w-3.5 text-white" aria-hidden="true" />
                      <span>Record Full Session</span>
                    </>
                  )}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={aiSummaryListening ? 'secondary' : 'primary'}
                  onClick={handleToggleAiRecordAndSummary}
                  className={
                    aiSummaryListening
                      ? 'ring-2 ring-[#4285F4] shadow-[0_0_20px_rgba(66,133,244,0.55),0_0_24px_rgba(52,168,83,0.35)]'
                      : '!bg-[linear-gradient(135deg,#4285F4_0%,#EA4335_35%,#FBBC05_68%,#34A853_100%)] !text-white !border-white/70 [text-shadow:0_1px_2px_rgba(0,0,0,0.45)] shadow-[0_0_18px_rgba(66,133,244,0.5),0_0_26px_rgba(52,168,83,0.32),0_4px_12px_rgba(234,67,53,0.28)] hover:brightness-105 hover:shadow-[0_0_24px_rgba(66,133,244,0.7),0_0_32px_rgba(251,188,5,0.45)]'
                  }
                >
                  {aiSummaryListening ? (
                    <>
                      <Square className="h-3.5 w-3.5 text-[#EA4335]" aria-hidden="true" />
                      <span>
                        Stop AI Summary (
                        {`${String(Math.floor(aiSecondsLeft / 60)).padStart(2, '0')}:${String(aiSecondsLeft % 60).padStart(2, '0')}`}
                        )
                      </span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-3.5 w-3.5 text-white" aria-hidden="true" />
                      <span>AI Record &amp; Summary</span>
                    </>
                  )}
                </Button>
              </div>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => void handleLeaveRoom()}
              >
                <PhoneOff className="h-3.5 w-3.5 text-red-600" aria-hidden="true" />
                <span>Leave Room</span>
              </Button>
            </div>
            {participants.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {participants.map((name, idx) => (
                  <Badge key={`${name}-${idx}`} tone="neutral">
                    {name}
                  </Badge>
                ))}
              </div>
            )}

            {(aiSummaryListening || summarizingChunk || aiChunkSummaries.length > 0) && (
              <div className="rounded-2xl border border-violet-200 bg-violet-50/70 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold text-violet-950">
                      AI Live Session Summaries (2-Minute Rolling Windows · Gemma 3 4B)
                    </p>
                    <p className="text-xs text-violet-700">
                      {aiSummaryListening
                        ? `Listening... Next automatic summary in ${String(Math.floor(aiSecondsLeft / 60)).padStart(2, '0')}:${String(aiSecondsLeft % 60).padStart(2, '0')}`
                        : summarizingChunk
                          ? 'Summarizing 2-minute audio window with local Gemma 3 4B...'
                          : 'Paused'}
                    </p>
                  </div>
                  {aiSummaryListening && aiChunkBufferPreview && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={summarizingChunk}
                      onClick={() => void flushAiSummaryChunk()}
                    >
                      <Sparkles className="h-3.5 w-3.5 text-violet-600" aria-hidden="true" />
                      <span>{summarizingChunk ? 'Summarizing...' : 'Summarize Now'}</span>
                    </Button>
                  )}
                </div>

                {aiChunkBufferPreview && (
                  <div className="rounded-xl border border-violet-200 bg-white/80 p-2.5 text-xs text-slate-700">
                    <span className="font-semibold text-violet-900">Current 2-min buffer: </span>
                    {aiChunkBufferPreview}
                  </div>
                )}

                {aiChunkSummaries.length > 0 && (
                  <div className="space-y-2">
                    {aiChunkSummaries.map((item) => (
                      <div
                        key={item.chunkIndex}
                        className="rounded-xl border border-violet-200 bg-white p-3 text-xs space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <Badge tone="brand">
                            Chunk #{item.chunkIndex} ({item.windowLabel})
                          </Badge>
                          <span className="text-[11px] text-slate-500">{item.provider}</span>
                        </div>
                        <p className="text-slate-800">{item.chunkSummary}</p>
                        {item.keyPoints.length > 0 && (
                          <ul className="list-disc pl-4 text-slate-600 space-y-0.5">
                            {item.keyPoints.map((pt, i) => (
                              <li key={i}>{pt}</li>
                            ))}
                          </ul>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {pendingRecording && (
              <div className="rounded-2xl border border-amber-300 bg-amber-50/90 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold text-amber-950">Save or Discard Recording?</p>
                    <p className="text-xs text-amber-800">{pendingRecording.title}</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="primary"
                      onClick={() => void handleSavePendingRecording()}
                    >
                      <Save className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Save to Local Storage</span>
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={handleDiscardPendingRecording}
                    >
                      <Trash2 className="h-3.5 w-3.5 text-red-600" aria-hidden="true" />
                      <span>Discard</span>
                    </Button>
                  </div>
                </div>
                {pendingRecording.kind === 'audio' ? (
                  <audio controls src={pendingRecording.previewUrl} className="w-full" />
                ) : (
                  <video
                    controls
                    src={pendingRecording.previewUrl}
                    className="w-full max-h-[340px] rounded-xl bg-black"
                  />
                )}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {savedRecordings.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Saved Session Recordings (Local Storage)</CardTitle>
            <CardDescription>
              Stored locally in your browser for quick review or download.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {savedRecordings.map((rec) => (
              <div
                key={rec.id}
                className="rounded-2xl border border-slate-200 bg-white p-3.5 space-y-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{rec.title}</p>
                    <p className="text-xs text-slate-500">
                      {new Date(rec.createdAt).toLocaleString()} &middot; {rec.kind.toUpperCase()}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <a
                      href={rec.dataUrl}
                      download={`${rec.title.replace(/[^\w-]+/g, '_')}.webm`}
                      className="inline-flex items-center gap-1 rounded-full border border-slate-300 px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <Download className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Download</span>
                    </a>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => handleDeleteSavedRecording(rec.id)}
                    >
                      <Trash2 className="h-3.5 w-3.5 text-red-600" aria-hidden="true" />
                      <span>Delete</span>
                    </Button>
                  </div>
                </div>
                {rec.kind === 'audio' ? (
                  <audio controls src={rec.dataUrl} className="w-full" />
                ) : (
                  <video
                    controls
                    src={rec.dataUrl}
                    className="w-full max-h-[320px] rounded-xl bg-black"
                  />
                )}
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {activeRoomInfo && (
        <div className="pt-2">
          <AiTutorPage />
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        {meetings.map((mtg) => (
          <Card key={mtg.id}>
            <CardHeader>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <CardTitle>{mtg.title}</CardTitle>
                  <CardDescription>
                    {new Date(mtg.scheduledAt).toLocaleString()} &middot; {mtg.durationMinutes} min
                  </CardDescription>
                </div>
                <Badge tone="brand">{mtg.provider}</Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-3 text-xs text-slate-600">
              <div className="flex flex-wrap gap-1.5">
                {mtg.waitingRoomEnabled && <Badge tone="neutral">Waiting Room</Badge>}
                {mtg.screenSharingAllowed && <Badge tone="neutral">Screen Share</Badge>}
                {mtg.recordingEnabled && <Badge tone="warning">Recording Consent Required</Badge>}
              </div>
              {mtg.provider === 'livekit' ? (
                <Button
                  size="sm"
                  disabled={joiningMeetingId === mtg.id}
                  onClick={() => handleJoinLiveKit(mtg)}
                  className="!bg-[linear-gradient(135deg,#2E1065_0%,#7E22CE_32%,#DB2777_68%,#F59E0B_100%)] !text-white !border-fuchsia-200/75 [text-shadow:0_1px_2px_rgba(0,0,0,0.45)] shadow-[0_0_20px_rgba(219,39,119,0.65),0_0_32px_rgba(168,85,247,0.45),0_4px_14px_rgba(245,158,11,0.35)] hover:brightness-110"
                >
                  {joiningMeetingId === mtg.id ? 'Connecting...' : 'Join LiveKit Room'}
                </Button>
              ) : mtg.joinUrl ? (
                <a
                  href={mtg.joinUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="tactile-pill-mint inline-flex min-h-[36px] items-center rounded-full px-4 py-1.5 text-sm font-semibold hover:brightness-[0.98]"
                >
                  Open Google Meet Link
                </a>
              ) : (
                <span>Google Meet space pending host creation.</span>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </PageSection>
  );
}
