import { API_PREFIX, healthResponseSchema } from '@focusly/shared';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import express, { type NextFunction, type Request, type Response } from 'express';
import jwt from 'jsonwebtoken';
import { createSecurityHeadersMiddleware, parseAllowedOrigins } from './middleware/security.js';
import { OllamaGemmaAdapter, type AIProviderAdapter } from './adapters/ai.adapter.js';
import { DevLogEmailAdapter, type EmailAdapter } from './adapters/email.adapter.js';
import { GeminiAdapter } from './adapters/gemini.adapter.js';
import { GoogleMeetAdapter, LiveKitAdapter } from './adapters/meeting.adapter.js';
import { S3PresignBoundaryAdapter, type ObjectStorageAdapter } from './adapters/storage.adapter.js';
import { VoiceBoundaryAdapter, type VoiceProviderAdapter } from './adapters/voice.adapter.js';
import { YouTubeDataApiAdapter, type YouTubeAdapter } from './adapters/youtube.adapter.js';
import type { ApiEnv } from './config/env.js';
import { createAdminRouter } from './modules/admin/adminCatalog.routes.js';
import { AiGatewayService } from './modules/ai-gateway/aiGateway.service.js';
import { AiRouterService } from './modules/ai-gateway/aiRouter.service.js';
import { createTutorRouter } from './modules/ai-gateway/tutor.routes.js';
import {
  InMemoryMeetingRepository,
  type MeetingRepository,
} from './modules/meetings/meeting.repository.js';
import { createMeetingRouter } from './modules/meetings/meeting.routes.js';
import { InMemoryRagRepository, type RagRepository } from './modules/rag/rag.repository.js';
import { createResourcesRouter } from './modules/rag/resources.routes.js';
import {
  InMemoryUploadRepository,
  type UploadRepository,
} from './modules/uploads/upload.repository.js';
import { createUploadRouter } from './modules/uploads/upload.routes.js';
import { createImageAskRouter, createVoiceRouter } from './modules/uploads/multimodal.routes.js';
import {
  InMemoryVideoRepository,
  type VideoRepository,
} from './modules/videos/video.repository.js';
import { createVideoRouter } from './modules/videos/video.routes.js';
import { InMemoryVideoTutorRepository } from './modules/videos/videoTutor.repository.js';
import {
  InMemoryAssessmentRepository,
  type AssessmentRepository,
} from './modules/assessments/assessment.repository.js';
import { createAssessmentRouter } from './modules/assessments/assessment.routes.js';
import {
  InMemoryPostLessonAssessmentRepository,
  MongoosePostLessonAssessmentRepository,
  type PostLessonAssessmentRepository,
} from './modules/assessments/postLessonAssessment.repository.js';
import { createPostLessonAssessmentRouter } from './modules/assessments/postLessonAssessment.routes.js';
import { PostLessonAssessmentService } from './modules/assessments/postLessonAssessment.service.js';
import {
  InMemoryRemedialRepository,
  MongooseRemedialRepository,
  type RemedialRepository,
} from './modules/remedial/remedial.repository.js';
import { createRemedialRouter } from './modules/remedial/remedial.routes.js';
import { RemedialService } from './modules/remedial/remedial.service.js';
import {
  InMemoryThreeLevelAssessmentRepository,
  MongooseThreeLevelAssessmentRepository,
  type ThreeLevelAssessmentRepository,
} from './modules/assessments/threeLevelAssessment.repository.js';
import { createThreeLevelAssessmentRouter } from './modules/assessments/threeLevelAssessment.routes.js';
import {
  InMemoryGuidedLearningRepository,
  MongooseGuidedLearningRepository,
} from './modules/guided-learning/guidedLearning.repository.js';
import { createGuidedLearningRouter } from './modules/guided-learning/guidedLearning.routes.js';
import { LearningOrchestratorService } from './modules/guided-learning/learningOrchestrator.service.js';
import { ThreeLevelAssessmentService } from './modules/assessments/threeLevelAssessment.service.js';
import { MongooseAuthRepository, type AuthRepository } from './modules/auth/auth.repository.js';
import { createAuthRouter } from './modules/auth/auth.routes.js';
import { AuthService } from './modules/auth/auth.service.js';
import { ensureDemoAccountSeeded } from './modules/demo/demoAccountSeed.js';
import {
  InMemoryCatalogueRepository,
  type CatalogueRepository,
} from './modules/catalogue/catalogue.repository.js';
import { createCatalogueReadRouter } from './modules/catalogue/catalogue.routes.js';
import {
  MongooseLearnerProfileRepository,
  type LearnerProfileRepository,
} from './modules/learner-profiles/learnerProfile.repository.js';
import { createLearnerProfileRouter } from './modules/learner-profiles/learnerProfile.routes.js';
import {
  InMemoryLessonSessionRepository,
  type LessonSessionRepository,
} from './modules/lessons/lessonSession.repository.js';
import { createLessonRouter } from './modules/lessons/lessonSession.routes.js';
import { LessonSessionService } from './modules/lessons/lessonSession.service.js';
import {
  InMemoryMasteryRepository,
  type MasteryRepository,
} from './modules/mastery/mastery.repository.js';
import { createMasteryRouter } from './modules/mastery/mastery.routes.js';
import { MasteryService } from './modules/mastery/mastery.service.js';
import {
  InMemoryOpportunityAndGamesRepository,
  type OpportunityAndGamesRepository,
} from './modules/opportunities/opportunity.repository.js';
import {
  createGamesRouter,
  createOpportunitiesRouter,
} from './modules/opportunities/opportunity.routes.js';
import { createCodingPracticeRouter } from './modules/opportunities/codingPractice.routes.js';
import { CodingPracticeService } from './modules/opportunities/codingPractice.service.js';
import { OpportunityDiscoveryService } from './modules/opportunities/opportunityDiscovery.service.js';
import { createPrivacyRouter } from './modules/privacy/privacy.routes.js';
import {
  InMemoryRoadmapRepository,
  type RoadmapRepository,
} from './modules/roadmaps/roadmap.repository.js';
import { createRoadmapRouter } from './modules/roadmaps/roadmap.routes.js';
import { RoadmapService } from './modules/roadmaps/roadmap.service.js';
import { createAchievementsAndRoutineRouter } from './modules/roadmaps/achievements.routes.js';
import {
  InMemoryRoutineAndAchievementsRepository,
  type RoutineAndAchievementsRepository,
} from './modules/roadmaps/routineAndAchievements.repository.js';
import {
  InMemorySubmissionRepository,
  type SubmissionRepository,
} from './modules/submissions/submission.repository.js';
import {
  createProgressRouter,
  createSubmissionRouter,
} from './modules/submissions/submission.routes.js';
import { SubmissionService } from './modules/submissions/submission.service.js';
import {
  InMemoryTelemetryRepository,
  type TelemetryRepository,
} from './modules/telemetry/telemetry.repository.js';
import { createTelemetryRouter } from './modules/telemetry/telemetry.routes.js';

export interface AppDependencies {
  authRepository?: AuthRepository;
  emailAdapter?: EmailAdapter;
  learnerProfileRepository?: LearnerProfileRepository;
  catalogueRepository?: CatalogueRepository;
  assessmentRepository?: AssessmentRepository;
  postLessonAssessmentRepository?: PostLessonAssessmentRepository;
  remedialRepository?: RemedialRepository;
  threeLevelAssessmentRepository?: ThreeLevelAssessmentRepository;
  masteryRepository?: MasteryRepository;
  roadmapRepository?: RoadmapRepository;
  routineAndAchievementsRepository?: RoutineAndAchievementsRepository;
  aiProviderAdapter?: AIProviderAdapter;
  geminiAdapter?: AIProviderAdapter;
  ragRepository?: RagRepository;
  lessonSessionRepository?: LessonSessionRepository;
  videoRepository?: VideoRepository;
  youtubeAdapter?: YouTubeAdapter;
  uploadRepository?: UploadRepository;
  storageAdapter?: ObjectStorageAdapter;
  voiceAdapter?: VoiceProviderAdapter;
  submissionRepository?: SubmissionRepository;
  meetingRepository?: MeetingRepository;
  opportunityRepository?: OpportunityAndGamesRepository;
  telemetryRepository?: TelemetryRepository;
  liveKitAdapter?: LiveKitAdapter;
  googleMeetAdapter?: GoogleMeetAdapter;
  dailyTokenBudget?: number;
}

/** Creates and configures the Express application for FOCUSLY. */
export function createApp(env: ApiEnv, deps: AppDependencies = {}) {
  const app = express();
  if (env.NODE_ENV === 'production' || env.NODE_ENV === 'staging') {
    app.set('trust proxy', 1);
  }

  const allowedOrigins = parseAllowedOrigins(env.WEB_ORIGIN);

  app.use(createSecurityHeadersMiddleware(env.NODE_ENV));
  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes(origin)) {
          callback(null, true);
          return;
        }
        callback(null, false);
      },
      credentials: true,
    }),
  );
  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());

  app.get(`${API_PREFIX}/health`, (_req: Request, res: Response) => {
    const payload = healthResponseSchema.parse({
      status: 'ok',
      service: 'focusly-api',
      version: '0.1.0',
      timestamp: new Date().toISOString(),
    });
    res.status(200).json(payload);
  });

  const authRepo = deps.authRepository ?? new MongooseAuthRepository();
  const emailAdapter = deps.emailAdapter ?? new DevLogEmailAdapter(env.EMAIL_PROVIDER_API_KEY);
  const authService = new AuthService(authRepo, emailAdapter, env);

  const profileRepo = deps.learnerProfileRepository ?? new MongooseLearnerProfileRepository();
  const catalogueRepo = deps.catalogueRepository ?? new InMemoryCatalogueRepository();
  const assessmentRepo = deps.assessmentRepository ?? new InMemoryAssessmentRepository();
  const masteryRepo = deps.masteryRepository ?? new InMemoryMasteryRepository();
  const masteryService = new MasteryService(masteryRepo);
  const roadmapRepo = deps.roadmapRepository ?? new InMemoryRoadmapRepository();
  const routineAndAchievementsRepo =
    deps.routineAndAchievementsRepository ?? new InMemoryRoutineAndAchievementsRepository();
  const roadmapService = new RoadmapService(roadmapRepo, catalogueRepo, masteryRepo);
  const lessonSessionRepo = deps.lessonSessionRepository ?? new InMemoryLessonSessionRepository();
  const lessonSessionService = new LessonSessionService(lessonSessionRepo);
  const geminiAdapter =
    deps.geminiAdapter ?? new GeminiAdapter(env.GEMINI_API_KEY, env.GEMINI_MODEL);
  const aiAdapter = deps.aiProviderAdapter ?? geminiAdapter;
  const routerPrimaryAdapter =
    deps.aiProviderAdapter ?? new OllamaGemmaAdapter(env.OLLAMA_BASE_URL, env.OLLAMA_MODEL);
  const ragRepo = deps.ragRepository ?? new InMemoryRagRepository();
  const remedialRepo =
    deps.remedialRepository ??
    (env.NODE_ENV === 'test' ? new InMemoryRemedialRepository() : new MongooseRemedialRepository());
  const aiGateway = new AiGatewayService(
    aiAdapter,
    catalogueRepo,
    masteryRepo,
    { dailyTokenBudget: deps.dailyTokenBudget },
    ragRepo,
    geminiAdapter,
    remedialRepo,
    profileRepo,
  );

  const videoRepo = deps.videoRepository ?? new InMemoryVideoRepository();
  const youtubeAdapter = deps.youtubeAdapter ?? new YouTubeDataApiAdapter(env.YOUTUBE_API_KEY);
  const aiRouter = new AiRouterService(
    routerPrimaryAdapter,
    geminiAdapter,
    ragRepo,
    youtubeAdapter,
    remedialRepo,
    profileRepo,
    masteryRepo,
  );
  const uploadRepo = deps.uploadRepository ?? new InMemoryUploadRepository();
  const storageAdapter =
    deps.storageAdapter ??
    new S3PresignBoundaryAdapter(env.OBJECT_STORAGE_ENDPOINT, env.OBJECT_STORAGE_BUCKET);
  const voiceAdapter = deps.voiceAdapter ?? new VoiceBoundaryAdapter();
  const submissionRepo = deps.submissionRepository ?? new InMemorySubmissionRepository();
  const submissionService = new SubmissionService(submissionRepo, masteryService);
  const meetingRepo = deps.meetingRepository ?? new InMemoryMeetingRepository();
  const liveKitAdapter =
    deps.liveKitAdapter ??
    new LiveKitAdapter(env.LIVEKIT_URL, env.LIVEKIT_API_KEY, env.LIVEKIT_API_SECRET);
  const googleMeetAdapter =
    deps.googleMeetAdapter ?? new GoogleMeetAdapter(env.GOOGLE_CLIENT_ID, env.GOOGLE_CLIENT_SECRET);
  const opportunityRepo = deps.opportunityRepository ?? new InMemoryOpportunityAndGamesRepository();
  const telemetryRepo = deps.telemetryRepository ?? new InMemoryTelemetryRepository();
  const threeLevelRepo =
    deps.threeLevelAssessmentRepository ??
    (env.NODE_ENV === 'test'
      ? new InMemoryThreeLevelAssessmentRepository()
      : new MongooseThreeLevelAssessmentRepository());
  const threeLevelService = new ThreeLevelAssessmentService(
    threeLevelRepo,
    aiAdapter,
    profileRepo,
    masteryService,
    roadmapRepo,
  );
  const postLessonRepo =
    deps.postLessonAssessmentRepository ??
    (env.NODE_ENV === 'test'
      ? new InMemoryPostLessonAssessmentRepository()
      : new MongoosePostLessonAssessmentRepository());
  const opportunityDiscoveryService = new OpportunityDiscoveryService(
    opportunityRepo,
    aiAdapter,
    geminiAdapter,
    profileRepo,
    masteryRepo,
    remedialRepo,
    threeLevelRepo,
  );
  const codingPracticeService = new CodingPracticeService(
    opportunityRepo,
    aiAdapter,
    geminiAdapter,
    profileRepo,
    masteryRepo,
    remedialRepo,
    threeLevelRepo,
  );
  const remedialService = new RemedialService(
    remedialRepo,
    postLessonRepo,
    aiAdapter,
    geminiAdapter,
    youtubeAdapter,
  );
  const postLessonService = new PostLessonAssessmentService(
    postLessonRepo,
    lessonSessionRepo,
    aiAdapter,
    masteryService,
    remedialService,
  );

  app.use(
    `${API_PREFIX}/auth`,
    createAuthRouter(authService, env, async (userId, email) => {
      if (env.NODE_ENV !== 'test') {
        await ensureDemoAccountSeeded(userId, email, {
          profileRepo,
          masteryRepo,
          roadmapRepo,
          remedialRepo,
          routineAndAchievementsRepo,
        });
      }
    }),
  );
  if (env.NODE_ENV !== 'test') {
    const seededDemoUsers = new Set<string>();
    app.use(API_PREFIX, async (req: Request, _res: Response, next: NextFunction) => {
      try {
        const authHeader = req.headers.authorization;
        if (authHeader?.startsWith('Bearer ')) {
          const token = authHeader.slice(7);
          const payload = jwt.verify(token, env.JWT_ACCESS_SECRET) as {
            sub?: string;
            email?: string;
          };
          if (payload.sub && payload.email && !seededDemoUsers.has(payload.sub)) {
            await ensureDemoAccountSeeded(payload.sub, payload.email, {
              profileRepo,
              masteryRepo,
              roadmapRepo,
              remedialRepo,
              routineAndAchievementsRepo,
            });
            seededDemoUsers.add(payload.sub);
          }
        }
      } catch {
        // Ignore invalid/expired tokens here; route-level requireAuth handles 401s.
      }
      next();
    });
  }
  app.use(
    `${API_PREFIX}/learners`,
    createLearnerProfileRouter(profileRepo, env, {
      authRepo,
      catalogueRepo,
      masteryRepo,
      roadmapRepo,
      routineAndAchievementsRepo,
    }),
  );
  app.use(`${API_PREFIX}/learners`, createMasteryRouter(masteryService, env));
  app.use(
    `${API_PREFIX}/catalog`,
    createCatalogueReadRouter(catalogueRepo, env, {
      profileRepo,
      masteryService,
      roadmapRepo,
    }),
  );
  app.use(
    `${API_PREFIX}/assessments/post-lesson`,
    createPostLessonAssessmentRouter(postLessonService, env),
  );
  app.use(`${API_PREFIX}/remedial`, createRemedialRouter(remedialService, env));
  app.use(
    `${API_PREFIX}/assessments/three-level`,
    createThreeLevelAssessmentRouter(threeLevelService, env),
  );
  app.use(`${API_PREFIX}/assessments`, createAssessmentRouter(assessmentRepo, env, masteryService));
  app.use(`${API_PREFIX}/roadmaps`, createRoadmapRouter(roadmapService, env));
  const guidedLearningRepo =
    env.NODE_ENV === 'test'
      ? new InMemoryGuidedLearningRepository()
      : new MongooseGuidedLearningRepository();
  const learningOrchestrator = new LearningOrchestratorService({
    guidedRepo: guidedLearningRepo,
    profileRepo,
    masteryRepo,
    catalogueRepo,
    remedialRepo,
    threeLevelRepo,
    masteryService,
    assessmentRepo,
  });
  app.use(
    `${API_PREFIX}/guided-learning`,
    createGuidedLearningRouter(learningOrchestrator, guidedLearningRepo, env),
  );
  app.use(
    `${API_PREFIX}/achievements`,
    createAchievementsAndRoutineRouter(routineAndAchievementsRepo, env),
  );
  app.use(`${API_PREFIX}/lessons`, createLessonRouter(lessonSessionService, env));
  app.use(`${API_PREFIX}/tutor`, createTutorRouter(aiGateway, aiAdapter, env, aiRouter));
  app.use(`${API_PREFIX}/resources`, createResourcesRouter(ragRepo, geminiAdapter, env));
  const videoTutorRepo = new InMemoryVideoTutorRepository();
  app.use(
    `${API_PREFIX}/videos`,
    createVideoRouter(videoRepo, youtubeAdapter, env, {
      geminiAdapter,
      videoTutorRepo,
      videoProcessorUrl: env.VIDEO_PROCESSOR_URL,
    }),
  );
  app.use(`${API_PREFIX}/uploads`, createUploadRouter(uploadRepo, storageAdapter, env));
  app.use(`${API_PREFIX}/images`, createImageAskRouter(uploadRepo, aiAdapter, env));
  app.use(`${API_PREFIX}/voice`, createVoiceRouter(voiceAdapter, env));
  app.use(
    `${API_PREFIX}/submissions`,
    createSubmissionRouter(submissionRepo, submissionService, env),
  );
  app.use(`${API_PREFIX}/progress`, createProgressRouter(submissionService, env));
  app.use(
    `${API_PREFIX}/opportunities`,
    createOpportunitiesRouter(opportunityRepo, env, opportunityDiscoveryService),
  );
  app.use(`${API_PREFIX}/coding-practice`, createCodingPracticeRouter(codingPracticeService, env));
  app.use(`${API_PREFIX}/games`, createGamesRouter(opportunityRepo, env));
  app.use(
    `${API_PREFIX}/privacy`,
    createPrivacyRouter(
      {
        authRepo,
        profileRepo,
        masteryRepo,
        roadmapRepo,
        submissionRepo,
      },
      env,
    ),
  );
  app.use(
    `${API_PREFIX}/meetings`,
    createMeetingRouter(meetingRepo, liveKitAdapter, googleMeetAdapter, env),
  );
  app.use(`${API_PREFIX}/admin`, createAdminRouter(catalogueRepo, env));
  app.use(`${API_PREFIX}/telemetry`, createTelemetryRouter(telemetryRepo, env));

  app.use((_req: Request, res: Response) => {
    res.status(404).json({ error: 'Not Found' });
  });

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    void _next;
    const message =
      env.NODE_ENV === 'production'
        ? 'Internal Server Error'
        : err instanceof Error
          ? err.message
          : 'Unknown error';
    res.status(500).json({ error: message });
  });

  return app;
}
