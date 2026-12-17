import {
  analyzeVideoQuestionSchema,
  analyzeVideoUrlSchema,
  saveVideoProgressSchema,
  videoSearchQuerySchema,
  videoTutorAskSchema,
  type VideoAnalysisSummary,
  type VideoAnalyzeResponse,
  type VideoProcessingStep,
  type VideoRecord,
  type VideoTutorAskInput,
  type VideoTutorChatMessage,
} from '@focusly/shared';
import crypto from 'node:crypto';
import { Router, type Request, type Response } from 'express';
import { z } from 'zod';
import { OllamaGemmaAdapter, type AIProviderAdapter } from '../../adapters/ai.adapter.js';
import type { YouTubeAdapter } from '../../adapters/youtube.adapter.js';
import type { ApiEnv } from '../../config/env.js';
import { requireAuth, validateBody, type AuthenticatedRequest } from '../auth/auth.middleware.js';
import type { VideoRepository } from './video.repository.js';
import {
  InMemoryVideoTutorRepository,
  type VideoTutorRepository,
} from './videoTutor.repository.js';

function formatTimestamp(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function extractYouTubeVideoIdFromUrl(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
  try {
    const parsed = new URL(trimmed);
    const vParam = parsed.searchParams.get('v');
    if (vParam && /^[a-zA-Z0-9_-]{6,}$/.test(vParam)) return vParam;
    const pathParts = parsed.pathname.split('/').filter(Boolean);
    const embedIdx = pathParts.findIndex((p) => p === 'embed' || p === 'shorts' || p === 'live');
    if (embedIdx >= 0 && pathParts[embedIdx + 1]) return pathParts[embedIdx + 1]!;
    if (parsed.hostname.includes('youtu.be') && pathParts[0]) return pathParts[0];
  } catch {
    const match = /(?:v=|youtu\.be\/|embed\/|shorts\/)([a-zA-Z0-9_-]{6,})/.exec(trimmed);
    return match?.[1] ?? null;
  }
  return null;
}

const geminiVideoAnalysisSchema = z.object({
  summary: z.string().min(1),
  overview: z.string().min(1).optional(),
  topics: z
    .array(
      z.object({
        id: z.string().min(1).optional(),
        title: z.string().min(1),
        startSeconds: z.number().min(0),
        endSeconds: z.number().min(0).optional(),
        description: z.string().min(1),
      }),
    )
    .default([]),
  importantConcepts: z.array(z.string().min(1)).default([]),
  keyExplanations: z.array(z.string().min(1)).default([]),
  examplesDiscussed: z.array(z.string().min(1)).default([]),
  finalTakeaways: z.array(z.string().min(1)).default([]),
  definitions: z
    .array(
      z.object({
        term: z.string().min(1),
        definition: z.string().min(1),
      }),
    )
    .default([]),
  keyLearningPoints: z.array(z.string().min(1)).default([]),
});

const geminiTutorReplySchema = z.object({
  answer: z.string().min(1),
});

function buildDeterministicAnalysis(video: VideoRecord): VideoAnalysisSummary {
  const segments = video.authorizedTranscriptSegments ?? [];
  const topics = segments.map((seg, idx) => ({
    id: `topic-${idx + 1}`,
    title: `Segment ${idx + 1} (${formatTimestamp(seg.startSeconds)} – ${formatTimestamp(seg.endSeconds)})`,
    startSeconds: seg.startSeconds,
    endSeconds: seg.endSeconds,
    timestampLabel: formatTimestamp(seg.startSeconds),
    description: seg.text,
  }));

  const summary =
    segments.length > 0
      ? segments.map((s) => s.text).join(' ')
      : video.relevanceRationale || video.title;

  return {
    videoId: video.videoId,
    title: video.title,
    channelTitle: video.channelTitle,
    transcriptAvailable: true,
    transcriptProvenance: video.transcriptProvenance,
    summary,
    overview: summary,
    topics,
    importantConcepts: topics.map((t) => t.title),
    keyExplanations: segments.map((s) => s.text),
    examplesDiscussed: [],
    finalTakeaways: segments.slice(-2).map((s) => s.text),
    definitions: [],
    keyLearningPoints: segments.map((s) => s.text),
    visualObservations: [],
    processingSteps: [
      {
        step: 'Transcript Retrieval',
        status: 'completed',
        detail: `Loaded ${segments.length} authorized transcript segments (${video.transcriptProvenance}).`,
      },
      {
        step: 'Audio Speech-to-Text (Whisper)',
        status: 'skipped',
        detail: 'Skipped because an authorized transcript is already available.',
      },
      {
        step: 'Structured Video Summary',
        status: 'completed',
        detail: 'Generated structured summary and clickable topic timeline.',
      },
    ],
    cached: false,
    analyzedAt: new Date().toISOString(),
    notice: `Structured from authorized transcript (${video.transcriptProvenance}).`,
  };
}

export interface VideoRouterOptions {
  geminiAdapter?: AIProviderAdapter;
  videoTutorRepo?: VideoTutorRepository;
  videoProcessorUrl?: string;
}

export function createVideoRouter(
  videoRepo: VideoRepository,
  youtubeAdapter: YouTubeAdapter,
  env: Pick<ApiEnv, 'JWT_ACCESS_SECRET'> &
    Partial<Pick<ApiEnv, 'OLLAMA_BASE_URL' | 'OLLAMA_MODEL'>>,
  options: VideoRouterOptions = {},
): Router {
  const router = Router();
  const tutorStateRepo = options.videoTutorRepo ?? new InMemoryVideoTutorRepository();
  const geminiAdapter = options.geminiAdapter;
  const videoProcessorUrl = options.videoProcessorUrl;
  const localGemmaAdapter = new OllamaGemmaAdapter(
    env.OLLAMA_BASE_URL ?? 'http://127.0.0.1:11434',
    env.OLLAMA_MODEL ?? 'gemma3:4b',
  );
  const isTestEnv = process.env.NODE_ENV === 'test';

  router.get('/search', requireAuth(env), async (req: Request, res: Response) => {
    const parsed = videoSearchQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid video search parameters' });
      return;
    }

    const { q, courseId } = parsed.data;
    const curated = await videoRepo.search(q, courseId);

    if (!q || !youtubeAdapter.isConfigured()) {
      res.status(200).json({
        videos: curated,
        liveYouTubeStatus: youtubeAdapter.isConfigured() ? 'idle' : 'not_configured',
      });
      return;
    }

    try {
      const liveVideos = await youtubeAdapter.searchVideos(q);
      const seen = new Set(curated.map((v) => v.videoId));
      const merged = [...curated, ...liveVideos.filter((v) => !seen.has(v.videoId))];
      res.status(200).json({
        videos: merged,
        liveYouTubeStatus: 'ok',
      });
    } catch {
      res.status(200).json({
        videos: curated,
        liveYouTubeStatus: 'unavailable',
      });
    }
  });

  router.get(
    '/:videoId/summary',
    requireAuth(env),
    async (req: AuthenticatedRequest, res: Response) => {
      const videoId = String(req.params.videoId);
      const cached = await tutorStateRepo.getCachedAnalysis(videoId);
      if (cached) {
        res.status(200).json({ analysis: cached });
        return;
      }

      const video = await videoRepo.findByVideoId(videoId);
      const hasAuthorizedTranscript =
        Boolean(video) &&
        video!.transcriptProvenance !== 'none' &&
        Array.isArray(video!.authorizedTranscriptSegments) &&
        video!.authorizedTranscriptSegments.length > 0;

      if (!hasAuthorizedTranscript && videoProcessorUrl && !isTestEnv) {
        try {
          const controller = new AbortController();
          const timer = setTimeout(() => controller.abort(), 30000);
          const pyRes = await fetch(`${videoProcessorUrl.replace(/\/$/, '')}/analyze-url`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            signal: controller.signal,
            body: JSON.stringify({
              youtubeUrl: `https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}`,
              videoId,
              transcriptSegments: [],
            }),
          });
          clearTimeout(timer);
          if (pyRes.ok) {
            const pyData = (await pyRes.json()) as {
              transcriptAvailable?: boolean;
              overview?: string | null;
              topics?: Array<{
                title: string;
                startSeconds: number;
                endSeconds?: number;
                description: string;
              }>;
              importantConcepts?: string[];
              keyExplanations?: string[];
              examplesDiscussed?: string[];
              finalTakeaways?: string[];
              visualObservations?: Array<{
                timestampSeconds: number;
                timestampLabel: string;
                observation: string;
              }>;
              processingSteps?: VideoProcessingStep[];
            };
            if (pyData.transcriptAvailable) {
              const pyAnalysis: VideoAnalysisSummary = {
                videoId,
                title: video?.title ?? `YouTube Video (${videoId})`,
                channelTitle: video?.channelTitle ?? 'YouTube',
                transcriptAvailable: true,
                transcriptProvenance: video?.transcriptProvenance ?? 'authorized_captions',
                summary: pyData.overview ?? null,
                overview: pyData.overview ?? null,
                topics: (pyData.topics ?? []).map((t, idx) => ({
                  id: `topic-${idx + 1}`,
                  title: t.title,
                  startSeconds: Math.max(0, Math.floor(t.startSeconds)),
                  endSeconds: t.endSeconds !== undefined ? Math.floor(t.endSeconds) : undefined,
                  timestampLabel: formatTimestamp(Math.max(0, t.startSeconds)),
                  description: t.description,
                })),
                importantConcepts: pyData.importantConcepts ?? [],
                keyExplanations: pyData.keyExplanations ?? [],
                examplesDiscussed: pyData.examplesDiscussed ?? [],
                finalTakeaways: pyData.finalTakeaways ?? [],
                definitions: [],
                keyLearningPoints: pyData.keyExplanations ?? [],
                visualObservations: pyData.visualObservations ?? [],
                processingSteps: pyData.processingSteps ?? [],
                cached: false,
                analyzedAt: new Date().toISOString(),
                notice: 'Deeply analyzed with local Gemma 3 4B.',
              };
              await tutorStateRepo.saveCachedAnalysis(pyAnalysis);
              res.status(200).json({ analysis: pyAnalysis });
              return;
            }
          }
        } catch {
          // Local Python video processor unavailable; continue to fallback
        }
      }

      if (!hasAuthorizedTranscript || !video) {
        const unavailable: VideoAnalysisSummary = {
          videoId,
          title: video?.title ?? `YouTube Video (${videoId})`,
          channelTitle: video?.channelTitle ?? 'YouTube',
          transcriptAvailable: false,
          transcriptProvenance: video?.transcriptProvenance ?? 'none',
          summary: null,
          topics: [],
          definitions: [],
          keyLearningPoints: [],
          cached: false,
          analyzedAt: new Date().toISOString(),
          notice:
            'Transcript/captions are unavailable for this video. Focusly never invents timestamps or summaries without an authorized transcript.',
        };
        res.status(200).json({ analysis: unavailable });
        return;
      }

      let analysis: VideoAnalysisSummary | null = null;
      const summaryAdapter = !isTestEnv ? localGemmaAdapter : geminiAdapter;
      if (summaryAdapter?.isConfigured()) {
        try {
          const transcriptText = video
            .authorizedTranscriptSegments!.map(
              (s) =>
                `[${formatTimestamp(s.startSeconds)}-${formatTimestamp(s.endSeconds)}] (${s.startSeconds}s-${s.endSeconds}s): ${s.text}`,
            )
            .join('\n');

          const raw = await summaryAdapter.generate({
            task: 'explanation',
            systemPrompt:
              'You are Focusly Local AI Video Analyzer (Gemma 3 4B). Deeply analyze ONLY the provided transcript segments and produce a complete chronological timestamped breakdown from start to end (e.g., 00:00-00:10 Intro, 00:10-00:15 Core Concept, etc.). Never invent timestamps outside the provided segments. Return strict JSON with keys: summary (string), overview (string), topics (array of {title, startSeconds, endSeconds, description}), importantConcepts (array of strings), keyExplanations (array of strings), examplesDiscussed (array of strings), finalTakeaways (array of strings), definitions (array of {term, definition}), keyLearningPoints (array of strings).',
            userPrompt: `Video Title: ${video.title}\nChannel: ${video.channelTitle}\nTranscript:\n${transcriptText}`,
            maxTokens: 1400,
            timeoutMs: 25000,
          });

          const parsedJson = geminiVideoAnalysisSchema.safeParse(JSON.parse(raw.rawText));
          if (parsedJson.success) {
            analysis = {
              videoId: video.videoId,
              title: video.title,
              channelTitle: video.channelTitle,
              transcriptAvailable: true,
              transcriptProvenance: video.transcriptProvenance,
              summary: parsedJson.data.summary,
              overview: parsedJson.data.overview ?? parsedJson.data.summary,
              topics: parsedJson.data.topics.map((t, idx) => ({
                id: t.id ?? `topic-${idx + 1}`,
                title: t.title,
                startSeconds: Math.max(0, Math.floor(t.startSeconds)),
                endSeconds: t.endSeconds !== undefined ? Math.floor(t.endSeconds) : undefined,
                timestampLabel: formatTimestamp(Math.max(0, t.startSeconds)),
                description: t.description,
              })),
              importantConcepts: parsedJson.data.importantConcepts,
              keyExplanations: parsedJson.data.keyExplanations,
              examplesDiscussed: parsedJson.data.examplesDiscussed,
              finalTakeaways: parsedJson.data.finalTakeaways,
              definitions: parsedJson.data.definitions,
              keyLearningPoints: parsedJson.data.keyLearningPoints,
              visualObservations: [],
              processingSteps: [
                {
                  step: 'Transcript Retrieval',
                  status: 'completed',
                  detail: `Loaded ${video.authorizedTranscriptSegments!.length} authorized transcript segments.`,
                },
                {
                  step: 'Structured Video Summary',
                  status: 'completed',
                  detail: 'Generated detailed overview, concepts, examples, and takeaways.',
                },
              ],
              cached: false,
              analyzedAt: new Date().toISOString(),
              notice: `Analyzed from authorized transcript (${video.transcriptProvenance}).`,
            };
          }
        } catch {
          // Fall back to deterministic transcript structuring below
        }
      }

      const finalAnalysis = analysis ?? buildDeterministicAnalysis(video);
      await tutorStateRepo.saveCachedAnalysis(finalAnalysis);
      res.status(200).json({ analysis: finalAnalysis });
    },
  );

  router.get(
    '/:videoId/progress',
    requireAuth(env),
    async (req: AuthenticatedRequest, res: Response) => {
      const videoId = String(req.params.videoId);
      const progress = await tutorStateRepo.getProgress(req.auth!.userId, videoId);
      res.status(200).json({ progress });
    },
  );

  router.put(
    '/:videoId/progress',
    requireAuth(env),
    validateBody(saveVideoProgressSchema),
    async (req: AuthenticatedRequest, res: Response) => {
      const videoId = String(req.params.videoId);
      const progress = await tutorStateRepo.saveProgress(req.auth!.userId, videoId, req.body);
      res.status(200).json({ progress });
    },
  );

  router.post(
    '/analyze-url',
    requireAuth(env),
    validateBody(analyzeVideoUrlSchema),
    async (req: AuthenticatedRequest, res: Response) => {
      const { youtubeUrl, permittedMediaPath } = req.body as {
        youtubeUrl: string;
        permittedMediaPath?: string;
      };
      const videoId = extractYouTubeVideoIdFromUrl(youtubeUrl);
      if (!videoId) {
        res.status(400).json({
          error: 'Invalid YouTube URL. Please provide a valid watch, share, or embed link.',
        });
        return;
      }

      const cached = await tutorStateRepo.getCachedAnalysis(videoId);
      if (cached) {
        res.status(200).json({ videoId, youtubeUrl, analysis: cached });
        return;
      }

      const video = await videoRepo.findByVideoId(videoId);
      const hasAuthorizedTranscript =
        Boolean(video) &&
        video!.transcriptProvenance !== 'none' &&
        Array.isArray(video!.authorizedTranscriptSegments) &&
        video!.authorizedTranscriptSegments.length > 0;

      if (videoProcessorUrl) {
        try {
          const controller = new AbortController();
          const timer = setTimeout(() => controller.abort(), 8000);
          const pyRes = await fetch(`${videoProcessorUrl.replace(/\/$/, '')}/analyze-url`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            signal: controller.signal,
            body: JSON.stringify({
              youtubeUrl,
              videoId,
              permittedMediaPath,
              transcriptSegments: hasAuthorizedTranscript
                ? video!.authorizedTranscriptSegments
                : [],
            }),
          });
          clearTimeout(timer);
          if (pyRes.ok) {
            const pyData = (await pyRes.json()) as {
              transcriptAvailable?: boolean;
              overview?: string | null;
              topics?: Array<{
                title: string;
                startSeconds: number;
                endSeconds?: number;
                description: string;
              }>;
              importantConcepts?: string[];
              keyExplanations?: string[];
              examplesDiscussed?: string[];
              finalTakeaways?: string[];
              visualObservations?: Array<{
                timestampSeconds: number;
                timestampLabel: string;
                observation: string;
              }>;
              processingSteps?: VideoProcessingStep[];
            };
            if (pyData.transcriptAvailable) {
              const pyAnalysis: VideoAnalysisSummary = {
                videoId,
                title: video?.title ?? `YouTube Video (${videoId})`,
                channelTitle: video?.channelTitle ?? 'YouTube',
                transcriptAvailable: true,
                transcriptProvenance: video?.transcriptProvenance ?? 'authorized_captions',
                summary: pyData.overview ?? null,
                overview: pyData.overview ?? null,
                topics: (pyData.topics ?? []).map((t, idx) => ({
                  id: `topic-${idx + 1}`,
                  title: t.title,
                  startSeconds: Math.max(0, Math.floor(t.startSeconds)),
                  endSeconds: t.endSeconds !== undefined ? Math.floor(t.endSeconds) : undefined,
                  timestampLabel: formatTimestamp(Math.max(0, t.startSeconds)),
                  description: t.description,
                })),
                importantConcepts: pyData.importantConcepts ?? [],
                keyExplanations: pyData.keyExplanations ?? [],
                examplesDiscussed: pyData.examplesDiscussed ?? [],
                finalTakeaways: pyData.finalTakeaways ?? [],
                definitions: [],
                keyLearningPoints: pyData.keyExplanations ?? [],
                visualObservations: pyData.visualObservations ?? [],
                processingSteps: pyData.processingSteps ?? [],
                cached: false,
                analyzedAt: new Date().toISOString(),
                notice: 'Analyzed via Python FastAPI + Gemma 3 4B pipeline.',
              };
              await tutorStateRepo.saveCachedAnalysis(pyAnalysis);
              res.status(200).json({ videoId, youtubeUrl, analysis: pyAnalysis });
              return;
            }
          }
        } catch {
          // Python video processor unavailable; fall back to Node pipeline cleanly
        }
      }

      if (hasAuthorizedTranscript && video) {
        const analysis = buildDeterministicAnalysis(video);
        await tutorStateRepo.saveCachedAnalysis(analysis);
        res.status(200).json({ videoId, youtubeUrl, analysis });
        return;
      }

      const unavailable: VideoAnalysisSummary = {
        videoId,
        title: video?.title ?? `YouTube Video (${videoId})`,
        channelTitle: video?.channelTitle ?? 'YouTube',
        transcriptAvailable: false,
        transcriptProvenance: video?.transcriptProvenance ?? 'none',
        summary: null,
        overview: null,
        topics: [],
        importantConcepts: [],
        keyExplanations: [],
        examplesDiscussed: [],
        finalTakeaways: [],
        definitions: [],
        keyLearningPoints: [],
        visualObservations: [],
        processingSteps: [
          {
            step: 'Transcript Retrieval',
            status: 'unavailable',
            detail: 'No authorized captions or stored transcript available for this video.',
          },
          {
            step: 'Audio Speech-to-Text (Whisper)',
            status: 'skipped',
            detail:
              'Skipped: YouTube streams are not downloaded without permission; provide a permitted local media path if available.',
          },
          {
            step: 'Frame Extraction & Visual Analysis (FFmpeg + Gemma 3 4B)',
            status: 'skipped',
            detail: 'Skipped: requires permitted local media stream.',
          },
        ],
        cached: false,
        analyzedAt: new Date().toISOString(),
        notice:
          'Transcript/captions are unavailable for this video. Focusly respects YouTube terms and never invents timestamps or summaries without an authorized source.',
      };
      res.status(200).json({ videoId, youtubeUrl, analysis: unavailable });
    },
  );

  router.post(
    '/:videoId/tutor',
    requireAuth(env),
    validateBody(videoTutorAskSchema),
    async (req: AuthenticatedRequest, res: Response) => {
      const videoId = String(req.params.videoId);
      const input = req.body as VideoTutorAskInput;
      const tsLabel = formatTimestamp(input.timestampSeconds);

      const [video, cachedAnalysis] = await Promise.all([
        videoRepo.findByVideoId(videoId),
        tutorStateRepo.getCachedAnalysis(videoId),
      ]);

      const hasTranscript =
        Boolean(video) &&
        video!.transcriptProvenance !== 'none' &&
        Array.isArray(video!.authorizedTranscriptSegments) &&
        video!.authorizedTranscriptSegments.length > 0;

      const nearbySegments = hasTranscript
        ? video!.authorizedTranscriptSegments!.filter(
            (seg) =>
              input.timestampSeconds >= seg.startSeconds - 90 &&
              input.timestampSeconds <= seg.endSeconds + 90,
          )
        : [];

      const activeSegments =
        nearbySegments.length > 0 ? nearbySegments : (video?.authorizedTranscriptSegments ?? []);

      const transcriptExcerpt = activeSegments
        .map((s) => `[${formatTimestamp(s.startSeconds)}] ${s.text}`)
        .join('\n');

      const modeInstruction =
        input.mode === 'explain_current_moment'
          ? `Explain clearly what is being taught right now around ${tsLabel}.`
          : input.mode === 'simpler'
            ? 'Give a simpler, beginner-friendly explanation using plain language and a clear analogy.'
            : input.mode === 'real_world'
              ? 'Provide one practical, technically accurate real-world software engineering example demonstrating this concept.'
              : 'Answer the student question clearly and concisely based on the video context.';

      let answer = '';
      const canUseLocalOrCloud =
        hasTranscript ||
        Boolean(cachedAnalysis?.summary) ||
        Boolean(input.learnerNotes) ||
        Boolean(video?.title);
      if (canUseLocalOrCloud) {
        const contextLines = [
          `Video Title: ${video?.title ?? `YouTube Video ${videoId}`}`,
          `Channel: ${video?.channelTitle ?? 'YouTube'}`,
          `Current Timestamp: ${tsLabel} (${Math.floor(input.timestampSeconds)}s)`,
          input.selectedTopicTitle ? `Selected Topic: ${input.selectedTopicTitle}` : '',
          cachedAnalysis?.summary ? `Video Summary: ${cachedAnalysis.summary}` : '',
          cachedAnalysis?.topics?.length
            ? `Video Timeline:\n${cachedAnalysis.topics.map((t) => `[${t.timestampLabel}${t.endSeconds !== undefined ? `-${formatTimestamp(t.endSeconds)}` : ''}] ${t.title}: ${t.description}`).join('\n')}`
            : '',
          cachedAnalysis?.visualObservations?.length
            ? `Visual Frame Observations:\n${cachedAnalysis.visualObservations.map((v) => `[${v.timestampLabel}] ${v.observation}`).join('\n')}`
            : '',
          transcriptExcerpt
            ? `Authorized Transcript Context:\n${transcriptExcerpt}`
            : 'Transcript Status: Unavailable (do not invent transcript quotes or timestamps).',
          input.learnerNotes ? `Student Notes: ${input.learnerNotes}` : '',
        ]
          .filter(Boolean)
          .join('\n\n');

        const tutorSystemPrompt =
          'You are Focusly Local YouTube AI Tutor (Gemma 3 4B). Ground your explanation strictly in the provided video summary, timeline, authorized transcript, selected topic, and current timestamp. Never fabricate timestamps or unseen transcript content. Return strict JSON: {"answer": "..."}.';
        const tutorUserPrompt = `${contextLines}\n\nInstruction: ${modeInstruction}\nStudent Question: ${input.question}`;

        if (!isTestEnv && localGemmaAdapter.isConfigured()) {
          try {
            const raw = await localGemmaAdapter.generate({
              task: 'tutor',
              systemPrompt: tutorSystemPrompt,
              userPrompt: tutorUserPrompt,
              maxTokens: 700,
              timeoutMs: 25000,
            });
            const parsed = geminiTutorReplySchema.safeParse(JSON.parse(raw.rawText));
            if (parsed.success) {
              answer = parsed.data.answer;
            }
          } catch {
            // Fall back below if Ollama is unavailable
          }
        }

        if (!answer && geminiAdapter?.isConfigured()) {
          try {
            const raw = await geminiAdapter.generate({
              task: 'tutor',
              systemPrompt: tutorSystemPrompt,
              userPrompt: tutorUserPrompt,
              maxTokens: 700,
              timeoutMs: 12000,
            });
            const parsed = geminiTutorReplySchema.safeParse(JSON.parse(raw.rawText));
            if (parsed.success) {
              answer = parsed.data.answer;
            }
          } catch {
            // Fall back cleanly below
          }
        }
      }

      if (!answer) {
        if (hasTranscript && activeSegments.length > 0) {
          const snippet = activeSegments.map((s) => s.text).join(' ');
          if (input.mode === 'simpler') {
            answer = `In simple terms at ${tsLabel}: ${snippet} Think of it like checking each piece of data against a blueprint before letting it into your app.`;
          } else if (input.mode === 'real_world') {
            answer = `Real-world example for ${tsLabel}: In a production web API, incoming JSON from a signup or checkout form is validated against a schema right at the route boundary (${snippet}).`;
          } else {
            answer = `At ${tsLabel}${input.selectedTopicTitle ? ` (${input.selectedTopicTitle})` : ''}: ${snippet}`;
          }
        } else if (input.learnerNotes) {
          answer = `Based on your notes at ${tsLabel} ("${input.learnerNotes.slice(0, 160)}"): ${input.question}`;
        } else {
          answer = `Transcript/captions are unavailable for "${video?.title ?? videoId}" at ${tsLabel}. Add a quick note about what is on screen at ${tsLabel} or ask a conceptual question about "${input.selectedTopicTitle ?? video?.title ?? 'this topic'}" so I can explain it clearly.`;
        }
      }

      const nowIso = new Date().toISOString();
      const userMessage: VideoTutorChatMessage = {
        id: `vmsg-${crypto.randomUUID().slice(0, 8)}`,
        role: 'user',
        content: input.question,
        timestampSeconds: input.timestampSeconds,
        timestampLabel: tsLabel,
        mode: input.mode,
        selectedTopicTitle: input.selectedTopicTitle,
        createdAt: nowIso,
      };
      const assistantMessage: VideoTutorChatMessage = {
        id: `vmsg-${crypto.randomUUID().slice(0, 8)}`,
        role: 'assistant',
        content: answer,
        timestampSeconds: input.timestampSeconds,
        timestampLabel: tsLabel,
        mode: input.mode,
        selectedTopicTitle: input.selectedTopicTitle,
        createdAt: nowIso,
      };

      const progress = await tutorStateRepo.appendChatMessages(req.auth!.userId, videoId, [
        userMessage,
        assistantMessage,
      ]);

      res.status(200).json({
        message: assistantMessage,
        progress,
      });
    },
  );

  router.post(
    '/:videoId/analyze',
    requireAuth(env),
    validateBody(analyzeVideoQuestionSchema),
    async (req: AuthenticatedRequest, res: Response) => {
      const videoId = String(req.params.videoId);
      const { timestampSeconds, question, learnerNotes } = req.body as {
        timestampSeconds: number;
        question: string;
        learnerNotes?: string;
      };

      const video = await videoRepo.findByVideoId(videoId);
      const tsLabel = formatTimestamp(timestampSeconds);

      if (!video) {
        const response: VideoAnalyzeResponse = {
          videoId,
          timestampSeconds,
          transcriptUsed: false,
          transcriptProvenance: 'none',
          answer: learnerNotes
            ? `Based on your notes at ${tsLabel} ("${learnerNotes.slice(0, 120)}..."), focus on the core concept behind your question: "${question}".`
            : `No authorized transcript or stored metadata is available for video ${videoId}. Please add brief learner notes for ${tsLabel} to receive contextual help.`,
          citations: [{ title: `YouTube Video ${videoId}`, timestampLabel: tsLabel }],
          notice:
            'No authorized transcript available; YouTube videos are never scraped without authorization.',
        };
        res.status(200).json(response);
        return;
      }

      const hasAuthorizedTranscript =
        video.transcriptProvenance !== 'none' &&
        Array.isArray(video.authorizedTranscriptSegments) &&
        video.authorizedTranscriptSegments.length > 0;

      if (hasAuthorizedTranscript) {
        const nearby = video.authorizedTranscriptSegments!.filter(
          (seg) =>
            timestampSeconds >= seg.startSeconds - 60 && timestampSeconds <= seg.endSeconds + 60,
        );
        const excerpt = (nearby.length > 0 ? nearby : video.authorizedTranscriptSegments!)
          .map((s) => s.text)
          .join(' ');

        const response: VideoAnalyzeResponse = {
          videoId,
          timestampSeconds,
          transcriptUsed: true,
          transcriptProvenance: video.transcriptProvenance,
          answer: `At ${tsLabel} in "${video.title}": ${excerpt}`,
          citations: [{ title: video.title, timestampLabel: tsLabel }],
          notice: `Grounded in authorized transcript (${video.transcriptProvenance}).`,
        };
        res.status(200).json(response);
        return;
      }

      const response: VideoAnalyzeResponse = {
        videoId,
        timestampSeconds,
        transcriptUsed: false,
        transcriptProvenance: 'none',
        answer: learnerNotes
          ? `Using permitted metadata for "${video.title}" and your notes at ${tsLabel}: ${video.relevanceRationale} Notes: ${learnerNotes}`
          : `Authorized transcript is unavailable for "${video.title}" (${video.attribution}). Permitted summary: ${video.relevanceRationale} You can paste your own notes at ${tsLabel} for deeper help.`,
        citations: [{ title: video.title, timestampLabel: tsLabel }],
        notice:
          'Transcript unavailable; answered from permitted metadata/learner notes in compliance with YouTube API policies.',
      };
      res.status(200).json(response);
    },
  );

  return router;
}
