import { resourceSearchQuerySchema, resourceSourceSchema } from '@focusly/shared';
import { Router, type Request, type Response } from 'express';
import type { AIProviderAdapter } from '../../adapters/ai.adapter.js';
import type { ApiEnv } from '../../config/env.js';
import { redactSensitiveData } from '../ai-gateway/redaction.js';
import {
  requireAuth,
  requireRole,
  validateBody,
  type AuthenticatedRequest,
} from '../auth/auth.middleware.js';
import type { RagRepository } from './rag.repository.js';

export function createResourcesRouter(
  ragRepo: RagRepository,
  geminiAdapter: AIProviderAdapter,
  env: Pick<ApiEnv, 'JWT_ACCESS_SECRET'>,
): Router {
  const router = Router();

  router.get('/search', requireAuth(env), async (req: Request, res: Response) => {
    const parsed = resourceSearchQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      res.status(400).json({ error: 'Query parameter q (min 2 chars) is required' });
      return;
    }

    const { q, courseId, allowExternalCloud } = parsed.data;
    const ragResults = await ragRepo.retrieveRelevant(q, courseId, 5);

    if (!allowExternalCloud) {
      res.status(200).json({
        results: ragResults,
        externalDiscoveryStatus: 'disabled',
      });
      return;
    }

    if (!geminiAdapter.isConfigured()) {
      res.status(200).json({
        results: ragResults,
        externalDiscoveryStatus: 'not_configured',
      });
      return;
    }

    try {
      const redactedQuery = redactSensitiveData(q);
      const raw = await geminiAdapter.generate({
        task: 'resource_discovery',
        systemPrompt:
          'Return JSON: {"suggestions": [{"title": string, "url": string, "publisher": string}]} with reputable educational links only.',
        userPrompt: `Find verified educational documentation for: ${redactedQuery}`,
        timeoutMs: 10_000,
        maxTokens: 400,
      });
      res.status(200).json({
        results: ragResults,
        externalDiscoveryStatus: 'ok',
        externalRaw: raw.rawText,
      });
    } catch {
      res.status(200).json({
        results: ragResults,
        externalDiscoveryStatus: 'unavailable',
      });
    }
  });

  router.post(
    '/admin',
    requireAuth(env),
    requireRole('admin', 'instructor'),
    validateBody(resourceSourceSchema),
    async (req: AuthenticatedRequest, res: Response) => {
      const resource = await ragRepo.addResource(req.body);
      res.status(201).json({ resource });
    },
  );

  return router;
}
