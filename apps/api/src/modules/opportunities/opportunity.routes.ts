import {
  createOpportunitySchema,
  discoverOpportunitiesRequestSchema,
  gameSessionInputSchema,
  opportunityInteractionSchema,
  saveMindTrainingProgressSchema,
  type MindTrainingVideoItem,
} from '@focusly/shared';
import { Router, type Request, type Response } from 'express';
import type { ApiEnv } from '../../config/env.js';
import {
  requireAuth,
  requireRole,
  validateBody,
  type AuthenticatedRequest,
} from '../auth/auth.middleware.js';
import type { OpportunityAndGamesRepository } from './opportunity.repository.js';
import type { OpportunityDiscoveryService } from './opportunityDiscovery.service.js';

export function createOpportunitiesRouter(
  repo: OpportunityAndGamesRepository,
  env: Pick<ApiEnv, 'JWT_ACCESS_SECRET'>,
  discoveryService?: OpportunityDiscoveryService,
): Router {
  const router = Router();

  router.get('/', requireAuth(env), async (req: Request, res: Response) => {
    const kind = typeof req.query.kind === 'string' ? req.query.kind : undefined;
    const streamId = typeof req.query.streamId === 'string' ? req.query.streamId : undefined;
    const opportunities = await repo.listOpportunities(kind, streamId);
    res.status(200).json({ opportunities });
  });

  router.get('/saved/me', requireAuth(env), async (req: AuthenticatedRequest, res: Response) => {
    const savedIds = await repo.listSavedIds(req.auth!.userId);
    res.status(200).json({ savedIds });
  });

  router.post('/:id/save', requireAuth(env), async (req: AuthenticatedRequest, res: Response) => {
    const opp = await repo.findOpportunityById(String(req.params.id));
    if (!opp) {
      res.status(404).json({ error: 'Opportunity not found' });
      return;
    }
    await repo.saveForUser(req.auth!.userId, opp.id);
    res.status(200).json({ saved: true, opportunityId: opp.id });
  });

  router.post(
    '/admin',
    requireAuth(env),
    requireRole('admin', 'mentor'),
    validateBody(createOpportunitySchema),
    async (req: AuthenticatedRequest, res: Response) => {
      const opportunity = await repo.createOpportunity(req.body);
      res.status(201).json({ opportunity });
    },
  );

  if (discoveryService) {
    router.post(
      '/discover',
      requireAuth(env),
      validateBody(discoverOpportunitiesRequestSchema),
      async (req: AuthenticatedRequest, res: Response) => {
        const result = await discoveryService.discover(req.auth!.userId, req.body);
        res.status(200).json(result);
      },
    );

    router.get(
      '/discovery/state',
      requireAuth(env),
      async (req: AuthenticatedRequest, res: Response) => {
        const state = await repo.getDiscoveryState(req.auth!.userId);
        res.status(200).json({ state });
      },
    );

    router.post(
      '/discovery/interact',
      requireAuth(env),
      validateBody(opportunityInteractionSchema),
      async (req: AuthenticatedRequest, res: Response) => {
        const state = await repo.recordDiscoveryInteraction(
          req.auth!.userId,
          req.body.opportunityId,
          req.body.action,
        );
        res.status(200).json({ state });
      },
    );
  }

  return router;
}

const MIND_TRAINING_VIDEOS: MindTrainingVideoItem[] = [
  {
    videoId: '4Vz6L8B73i4',
    embedUrl: 'https://www.youtube.com/embed/4Vz6L8B73i4',
    watchUrl: 'https://www.youtube.com/watch?v=4Vz6L8B73i4',
    title: 'Mind Training Session 1 — Focus & Cognitive Clarity',
    channelName: 'YouTube Learning Channel',
    reflectionQuestions: [
      {
        id: 'v1-q1',
        prompt:
          'What key focus or mindset technique from this video can you apply in your next study session?',
      },
      {
        id: 'v1-q2',
        prompt: 'Which distraction or mental habit did this video help you notice?',
      },
    ],
  },
  {
    videoId: '8e3RC1L5V_Y',
    embedUrl: 'https://www.youtube.com/embed/8e3RC1L5V_Y',
    watchUrl: 'https://www.youtube.com/watch?v=8e3RC1L5V_Y',
    title: 'Mind Training Session 2 — Resilient Problem Solving',
    channelName: 'YouTube Learning Channel',
    reflectionQuestions: [
      {
        id: 'v2-q1',
        prompt:
          'How will you apply the strategy from this video when facing a difficult technical concept?',
      },
      {
        id: 'v2-q2',
        prompt: 'Write one concrete action step you will take this week based on this session.',
      },
    ],
  },
];

const oEmbedCache = new Map<string, { title: string; channelName: string }>();

async function resolveVideoMetadata(item: MindTrainingVideoItem): Promise<MindTrainingVideoItem> {
  const cached = oEmbedCache.get(item.videoId);
  if (cached) {
    return { ...item, title: cached.title, channelName: cached.channelName };
  }
  if (process.env.NODE_ENV === 'test') {
    return item;
  }
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2500);
    const resp = await fetch(
      `https://www.youtube.com/oembed?url=${encodeURIComponent(item.watchUrl)}&format=json`,
      { signal: controller.signal },
    );
    clearTimeout(timer);
    if (resp.ok) {
      const data = (await resp.json()) as { title?: string; author_name?: string };
      if (data.title && data.author_name) {
        const meta = { title: data.title, channelName: data.author_name };
        oEmbedCache.set(item.videoId, meta);
        return { ...item, ...meta };
      }
    }
  } catch {
    // Use fallback title & channelName when offline
  }
  return item;
}

export function createGamesRouter(
  repo: OpportunityAndGamesRepository,
  env: Pick<ApiEnv, 'JWT_ACCESS_SECRET'>,
): Router {
  const router = Router();

  router.get('/mind-training/videos', async (_req: Request, res: Response) => {
    const videos = await Promise.all(MIND_TRAINING_VIDEOS.map(resolveVideoMetadata));
    res.status(200).json({ videos });
  });

  router.get(
    '/mind-training/progress/me',
    requireAuth(env),
    async (req: AuthenticatedRequest, res: Response) => {
      const progress = await repo.listMindTrainingProgress(req.auth!.userId);
      res.status(200).json({ progress });
    },
  );

  router.put(
    '/mind-training/videos/:videoId/progress',
    requireAuth(env),
    validateBody(saveMindTrainingProgressSchema),
    async (req: AuthenticatedRequest, res: Response) => {
      const videoId = String(req.params.videoId);
      const exists = MIND_TRAINING_VIDEOS.some((v) => v.videoId === videoId);
      if (!exists) {
        res.status(404).json({ error: 'Mind training video not found' });
        return;
      }
      const progress = await repo.saveMindTrainingProgress(req.auth!.userId, videoId, req.body);
      res.status(200).json({ progress });
    },
  );

  router.get('/', requireAuth(env), async (_req: Request, res: Response) => {
    const games = await repo.listGames();
    res.status(200).json({ games });
  });

  router.get('/me/history', requireAuth(env), async (req: AuthenticatedRequest, res: Response) => {
    const history = await repo.listGameHistory(req.auth!.userId);
    res.status(200).json({ history });
  });

  router.post(
    '/:id/sessions',
    requireAuth(env),
    validateBody(gameSessionInputSchema),
    async (req: AuthenticatedRequest, res: Response) => {
      const game = await repo.findGameById(String(req.params.id));
      if (!game) {
        res.status(404).json({ error: 'Cognitive game not found' });
        return;
      }
      const record = await repo.recordGameSession(req.auth!.userId, game.id, req.body);
      res.status(201).json({ participation: record });
    },
  );

  return router;
}
