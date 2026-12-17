import { createMeetingSchema, joinMeetingTokenSchema } from '@focusly/shared';
import { Router, type Response } from 'express';
import { z } from 'zod';
import { OllamaGemmaAdapter } from '../../adapters/ai.adapter.js';
import type { GoogleMeetAdapter, LiveKitAdapter } from '../../adapters/meeting.adapter.js';
import type { ApiEnv } from '../../config/env.js';
import {
  requireAuth,
  requireRole,
  validateBody,
  type AuthenticatedRequest,
} from '../auth/auth.middleware.js';
import type { MeetingRepository } from './meeting.repository.js';

const summarizeChunkSchema = z.object({
  chunkIndex: z.number().int().min(1),
  transcriptText: z.string().trim().min(1).max(6000),
  previousSummary: z.string().trim().max(1000).optional(),
  sessionTitle: z.string().trim().max(200).optional(),
});

const chunkSummaryResponseSchema = z.object({
  chunkSummary: z.string().min(1),
  keyPoints: z.array(z.string().min(1)).max(5).default([]),
  rollingSummary: z.string().min(1),
});

function formatWindowLabel(chunkIndex: number): string {
  const startMin = (chunkIndex - 1) * 2;
  const endMin = chunkIndex * 2;
  return `${String(startMin).padStart(2, '0')}:00 - ${String(endMin).padStart(2, '0')}:00`;
}

export function createMeetingRouter(
  repo: MeetingRepository,
  liveKit: LiveKitAdapter,
  googleMeet: GoogleMeetAdapter,
  env: Pick<ApiEnv, 'JWT_ACCESS_SECRET'> &
    Partial<Pick<ApiEnv, 'OLLAMA_BASE_URL' | 'OLLAMA_MODEL'>>,
): Router {
  const router = Router();
  const localGemmaAdapter = new OllamaGemmaAdapter(
    env.OLLAMA_BASE_URL ?? 'http://127.0.0.1:11434',
    env.OLLAMA_MODEL ?? 'gemma3:4b',
  );
  const isTestEnv = process.env.NODE_ENV === 'test';

  router.get('/providers/status', requireAuth(env), (_req: AuthenticatedRequest, res: Response) => {
    res.status(200).json({
      livekitConfigured: liveKit.isConfigured(),
      googleMeetConfigured: googleMeet.isConfigured(),
      googleMeetAddonNote:
        'Google Meet Add-on is a separately deployed web app requiring Cloud project and Marketplace installation.',
    });
  });

  router.get('/', requireAuth(env), async (_req: AuthenticatedRequest, res: Response) => {
    const meetings = await repo.listAll();
    res.status(200).json({ meetings });
  });

  router.post(
    '/',
    requireAuth(env),
    requireRole('instructor', 'mentor', 'admin'),
    validateBody(createMeetingSchema),
    async (req: AuthenticatedRequest, res: Response) => {
      const meeting = await repo.create(req.auth!.userId, req.body);
      res.status(201).json({ meeting });
    },
  );

  router.get('/:id', requireAuth(env), async (req: AuthenticatedRequest, res: Response) => {
    const meeting = await repo.findById(String(req.params.id));
    if (!meeting) {
      res.status(404).json({ error: 'Meeting not found' });
      return;
    }
    res.status(200).json({ meeting });
  });

  router.post(
    '/:id/join-token',
    requireAuth(env),
    validateBody(joinMeetingTokenSchema),
    async (req: AuthenticatedRequest, res: Response) => {
      const meeting = await repo.findById(String(req.params.id));
      if (!meeting) {
        res.status(404).json({ error: 'Meeting not found' });
        return;
      }

      if (meeting.recordingEnabled && !req.body.recordingConsent) {
        res.status(403).json({
          error: 'Explicit recording consent is required to join this recorded session.',
        });
        return;
      }

      if (!liveKit.isConfigured()) {
        res.status(501).json({
          error:
            'LiveKit is not configured. Set LIVEKIT_URL, LIVEKIT_API_KEY, and LIVEKIT_API_SECRET.',
        });
        return;
      }

      const isHost = meeting.hostUserId === req.auth!.userId || req.auth!.roles.includes('admin');
      const { token, serverUrl } = liveKit.issueJoinToken({
        roomName: meeting.externalSpaceId ?? `room-${meeting.id}`,
        participantId: req.auth!.userId,
        isHost,
        canPublish: true,
      });

      res.status(200).json({
        provider: 'livekit',
        serverUrl,
        token,
        waitingRoomEnabled: meeting.waitingRoomEnabled,
      });
    },
  );

  router.post(
    '/:id/google-meet-space',
    requireAuth(env),
    requireRole('instructor', 'mentor', 'admin'),
    async (req: AuthenticatedRequest, res: Response) => {
      const meeting = await repo.findById(String(req.params.id));
      if (!meeting) {
        res.status(404).json({ error: 'Meeting not found' });
        return;
      }

      if (!googleMeet.isConfigured()) {
        res.status(501).json({
          error:
            'Google Meet REST API is not configured. Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET.',
        });
        return;
      }

      try {
        const space = await googleMeet.createSpace();
        const updated = await repo.update({
          ...meeting,
          provider: 'google_meet',
          externalSpaceId: space.externalSpaceId,
          joinUrl: space.joinUrl ?? null,
        });
        res.status(200).json({ meeting: updated });
      } catch (err) {
        res.status(501).json({
          error: err instanceof Error ? err.message : 'Google Meet space creation unavailable',
        });
      }
    },
  );

  router.post(
    '/:id/summarize-chunk',
    requireAuth(env),
    validateBody(summarizeChunkSchema),
    async (req: AuthenticatedRequest, res: Response) => {
      const { chunkIndex, transcriptText, previousSummary, sessionTitle } = req.body as z.infer<
        typeof summarizeChunkSchema
      >;
      const windowLabel = formatWindowLabel(chunkIndex);

      if (!isTestEnv && localGemmaAdapter.isConfigured()) {
        try {
          const raw = await localGemmaAdapter.generate({
            task: 'explanation',
            systemPrompt:
              'You are Focusly Live Classroom AI Summarizer running on local Gemma 3 4B. Summarize ONLY the latest 2-minute audio transcript chunk concisely so the context window stays small. Return strict JSON: {"chunkSummary": string, "keyPoints": string[], "rollingSummary": string}. Keep "rollingSummary" to 2 concise sentences combining the previous summary (if any) with this chunk.',
            userPrompt: JSON.stringify({
              sessionTitle: sessionTitle ?? 'Live Classroom',
              windowLabel,
              previousSummary: previousSummary ?? '',
              latestTwoMinuteTranscript: transcriptText,
            }),
            timeoutMs: 25_000,
            maxTokens: 450,
          });
          const parsed = chunkSummaryResponseSchema.safeParse(JSON.parse(raw.rawText));
          if (parsed.success) {
            res.status(200).json({
              chunkIndex,
              windowLabel,
              chunkSummary: parsed.data.chunkSummary,
              keyPoints: parsed.data.keyPoints,
              rollingSummary: parsed.data.rollingSummary,
              provider: 'ollama-gemma',
            });
            return;
          }
        } catch {
          // Fall back cleanly below if Ollama is unavailable
        }
      }

      const compactChunk = transcriptText.replace(/\s+/g, ' ').trim();
      const snippet = compactChunk.length > 260 ? `${compactChunk.slice(0, 260)}...` : compactChunk;
      const rolling = previousSummary
        ? `${previousSummary.slice(0, 180)} | ${windowLabel}: ${snippet.slice(0, 140)}`
        : `${windowLabel}: ${snippet.slice(0, 200)}`;
      res.status(200).json({
        chunkIndex,
        windowLabel,
        chunkSummary: `Window ${windowLabel}: ${snippet}`,
        keyPoints: [snippet],
        rollingSummary: rolling,
        provider: 'local-fallback',
      });
    },
  );

  return router;
}
