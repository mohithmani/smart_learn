import {
  imageAskSchema,
  voiceSynthesizeSchema,
  voiceTranscribeSchema,
  type ImageAskInput,
  type ImageAskResponse,
  type VoiceSynthesizeInput,
  type VoiceTranscribeInput,
} from '@focusly/shared';
import { Router, type Response } from 'express';
import type { AIProviderAdapter } from '../../adapters/ai.adapter.js';
import type { VoiceProviderAdapter } from '../../adapters/voice.adapter.js';
import type { ApiEnv } from '../../config/env.js';
import { requireAuth, validateBody, type AuthenticatedRequest } from '../auth/auth.middleware.js';
import type { UploadRepository } from './upload.repository.js';

export function createImageAskRouter(
  uploadRepo: UploadRepository,
  aiAdapter: AIProviderAdapter,
  env: Pick<ApiEnv, 'JWT_ACCESS_SECRET'>,
): Router {
  const router = Router();

  router.post(
    '/ask',
    requireAuth(env),
    validateBody(imageAskSchema),
    async (req: AuthenticatedRequest, res: Response) => {
      const { uploadId, mode, question, consentToAiProcessing } = req.body as ImageAskInput;
      if (!consentToAiProcessing) {
        res.status(403).json({ error: 'Explicit AI processing consent is required' });
        return;
      }

      const upload = await uploadRepo.findById(uploadId);
      if (!upload) {
        res.status(404).json({ error: 'Uploaded file not found' });
        return;
      }
      if (upload.userId !== req.auth!.userId) {
        res.status(403).json({ error: 'Forbidden: upload ownership required' });
        return;
      }
      if (upload.malwareScanStatus === 'infected') {
        res.status(403).json({ error: 'Upload blocked: failed malware scan' });
        return;
      }

      try {
        const raw = await aiAdapter.generate({
          task: 'explanation',
          systemPrompt:
            mode === 'handwriting'
              ? 'Analyze handwritten scan conservatively and preserve uncertainty.'
              : 'Analyze study image/document and answer clearly.',
          userPrompt: `Mode=${mode} ObjectKey=${upload.objectKey} Question=${question}`,
          timeoutMs: 15_000,
          maxTokens: 600,
        });

        const response: ImageAskResponse = {
          uploadId,
          mode,
          provider: raw.provider,
          answer: raw.rawText,
          confidence: mode === 'handwriting' ? 'low' : 'medium',
          ...(mode === 'handwriting'
            ? {
                uncertaintyNotice:
                  'Handwriting recognition may be uncertain; please verify transcribed characters and formulas.',
              }
            : {}),
        };
        res.status(200).json(response);
      } catch (err) {
        res.status(503).json({
          error: `Vision/OCR provider (${aiAdapter.id}) is unavailable: ${
            err instanceof Error ? err.message : 'connection failed'
          }`,
        });
      }
    },
  );

  return router;
}

export function createVoiceRouter(
  voiceAdapter: VoiceProviderAdapter,
  env: Pick<ApiEnv, 'JWT_ACCESS_SECRET'>,
): Router {
  const router = Router();

  router.post(
    '/transcribe',
    requireAuth(env),
    validateBody(voiceTranscribeSchema),
    async (req: AuthenticatedRequest, res: Response) => {
      const { uploadId, language, microphoneConsent } = req.body as VoiceTranscribeInput;
      if (!microphoneConsent) {
        res.status(403).json({ error: 'Explicit microphone consent is required' });
        return;
      }
      if (!voiceAdapter.isConfigured()) {
        res.status(501).json({
          error: 'Speech-to-text provider is not configured',
          language,
        });
        return;
      }
      const result = await voiceAdapter.transcribe(uploadId, language);
      res.status(200).json({ ...result, language });
    },
  );

  router.post(
    '/synthesize',
    requireAuth(env),
    validateBody(voiceSynthesizeSchema),
    async (req: AuthenticatedRequest, res: Response) => {
      const { text, language } = req.body as VoiceSynthesizeInput;
      if (!voiceAdapter.isConfigured()) {
        res.status(501).json({
          error: 'Text-to-speech provider is not configured',
          language,
        });
        return;
      }
      const result = await voiceAdapter.synthesize(text, language);
      res.status(200).json({ ...result, language });
    },
  );

  return router;
}
