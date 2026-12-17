import {
  structuredAiOutputSchema,
  type TutorMessageInput,
  type TutorMessageResponse,
} from '@focusly/shared';
import type { AIProviderAdapter } from '../../adapters/ai.adapter.js';
import { HttpError } from '../auth/auth.service.js';
import type { CatalogueRepository } from '../catalogue/catalogue.repository.js';
import type { LearnerProfileRepository } from '../learner-profiles/learnerProfile.repository.js';
import type { MasteryRepository } from '../mastery/mastery.repository.js';
import type { RagRepository } from '../rag/rag.repository.js';
import type { RemedialRepository } from '../remedial/remedial.repository.js';
import { buildLearnerUnderstandingContext } from './learnerContext.js';
import { moderateText } from './moderation.js';
import { buildUserPrompt, getPromptTemplate } from './promptRegistry.js';
import { redactSensitiveData } from './redaction.js';
import { checkStudyRelevance } from './studyRelevance.js';
import { fetchTopicImages } from './topicImages.js';

export interface AiGatewayOptions {
  dailyTokenBudget?: number;
  timeoutMs?: number;
  maxRetries?: number;
  maxTokensPerRequest?: number;
}

export class AiGatewayService {
  private readonly usageByUser = new Map<string, number>();
  private readonly dailyTokenBudget: number;
  private readonly timeoutMs: number;
  private readonly maxRetries: number;
  private readonly maxTokensPerRequest: number;

  constructor(
    private readonly primaryAdapter: AIProviderAdapter,
    private readonly catalogueRepo: CatalogueRepository,
    private readonly masteryRepo: MasteryRepository,
    options: AiGatewayOptions = {},
    private readonly ragRepo?: RagRepository,
    private readonly cloudFallbackAdapter?: AIProviderAdapter,
    private readonly remedialRepo?: RemedialRepository,
    private readonly profileRepo?: LearnerProfileRepository,
  ) {
    this.dailyTokenBudget = options.dailyTokenBudget ?? 20_000;
    this.timeoutMs = options.timeoutMs ?? 45_000;
    this.maxRetries = options.maxRetries ?? 2;
    this.maxTokensPerRequest = options.maxTokensPerRequest ?? 1500;
  }

  getRemainingBudget(userId: string): number {
    const used = this.usageByUser.get(userId) ?? 0;
    return Math.max(0, this.dailyTokenBudget - used);
  }

  async handleTutorMessage(
    userId: string,
    input: TutorMessageInput,
  ): Promise<TutorMessageResponse> {
    if (!input.consentToAiProcessing) {
      throw new HttpError(403, 'Explicit AI processing consent is required.');
    }

    const inputCheck = moderateText(input.question);
    if (!inputCheck.allowed) {
      throw new HttpError(400, inputCheck.reason ?? 'Blocked by safety filter');
    }

    const relevanceCheck = checkStudyRelevance(input.question, input.topic);
    if (!relevanceCheck.isStudyRelated) {
      return {
        provider: this.primaryAdapter.id,
        model: this.primaryAdapter.model,
        promptVersion: getPromptTemplate(input.task).version,
        output: {
          answer:
            'This question does not appear to be related to study or your selected course. Please ask a study-related question so AI tokens are not wasted.',
          confidence: 'low',
          limitations: 'Blocked before AI generation to save tokens on off-topic requests.',
          nextAction: 'Ask a concept, coding, or coursework question instead.',
          citations: [],
          relatedImages: [],
          conceptDeviation: true,
          deviationReason: relevanceCheck.reason,
        },
        telemetry: {
          estimatedTokens: 0,
          remainingBudget: this.getRemainingBudget(userId),
          latencyMs: 0,
        },
      };
    }

    const estimatedRequestTokens = Math.ceil(input.question.length / 4) + 250;
    const remainingBefore = this.getRemainingBudget(userId);
    if (remainingBefore < estimatedRequestTokens) {
      throw new HttpError(429, 'Daily AI token budget exceeded. Please try again tomorrow.');
    }

    const course = input.courseId ? await this.catalogueRepo.findCourseById(input.courseId) : null;
    const mastery = input.conceptId
      ? await this.masteryRepo.findByLearnerAndConcept(userId, input.conceptId)
      : null;

    const passages = this.ragRepo
      ? await this.ragRepo.retrieveRelevant(input.question, input.courseId, 3)
      : [];

    const learnerContext = await buildLearnerUnderstandingContext({
      userId,
      remedialRepo: this.remedialRepo,
      profileRepo: this.profileRepo,
      masteryRepo: this.masteryRepo,
    });

    const template = getPromptTemplate(input.task);
    const courseLabel = course?.title ?? input.topic;
    const baseUserPrompt = buildUserPrompt({
      question: input.question,
      courseTitle: courseLabel,
      conceptName: mastery?.conceptName,
      masteryScore: mastery?.masteryScore,
      retrievedContext: passages.map(
        (p) => `[${p.title} | ${p.publisher} | ${p.url}] ${p.excerpt}`,
      ),
    });
    const userPrompt = learnerContext ? `${learnerContext}\n\n${baseUserPrompt}` : baseUserPrompt;

    const realWorldInstruction =
      'In "realWorldExample", provide ONE technically accurate, practical real-world example directly related to the concept: prefer software applications, industry use cases, and everyday technology; explain concisely how it connects to the concept; match the student\'s course and understanding level; avoid generic, unrelated, or repetitive examples; and never fabricate real-world applications.';
    const systemPromptWithStudyGuard = `${template.systemPrompt} Always answer any educational, programming, computer science, syllabus, or general study question clearly and thoroughly (even if not covered in the Optional Reference Sources) using clean Markdown formatting (headings, bold highlights, bullet/numbered lists, tables, and code blocks where helpful). ${realWorldInstruction} Tailor your explanation depth and examples to the learner's stored understanding and ability when provided. Keep "conceptDeviation": false for all study, coding, and syllabus questions. ONLY set "conceptDeviation": true with a brief "deviationReason" if the input is clearly non-educational chatter (such as jokes, movies, sports, gossip, recipes, or entertainment) completely unrelated to studying.`;

    const imagesPromise = fetchTopicImages(input.question, 2);
    const start = Date.now();
    let lastError: unknown;

    const tryProvider = async (adapter: AIProviderAdapter, promptText: string) => {
      const raw = await adapter.generate({
        task: input.task,
        systemPrompt: systemPromptWithStudyGuard,
        userPrompt: promptText,
        timeoutMs: this.timeoutMs,
        maxTokens: this.maxTokensPerRequest,
      });

      let parsedJson: unknown;
      try {
        parsedJson = JSON.parse(raw.rawText);
      } catch {
        throw new HttpError(502, 'AI provider returned malformed JSON');
      }

      const validated = structuredAiOutputSchema.safeParse(parsedJson);
      if (!validated.success) {
        throw new HttpError(502, 'AI provider output failed structured schema validation');
      }

      const outputCheck = moderateText(validated.data.answer);
      if (!outputCheck.allowed) {
        throw new HttpError(502, 'AI provider output blocked by safety moderation');
      }

      const relatedImages = validated.data.conceptDeviation ? [] : await imagesPromise;
      const ragCitations = passages.map((p) => ({ title: p.title, url: p.url }));
      const mergedCitations = ragCitations.length > 0 ? ragCitations : validated.data.citations;
      const limitations =
        passages.length === 0
          ? 'Not enough evidence in approved course sources; verify with official documentation.'
          : validated.data.limitations;

      const totalTokens = estimatedRequestTokens + Math.ceil(validated.data.answer.length / 4);
      const nextUsed = (this.usageByUser.get(userId) ?? 0) + totalTokens;
      this.usageByUser.set(userId, nextUsed);

      return {
        provider: raw.provider,
        model: raw.model,
        promptVersion: template.version,
        output: {
          ...validated.data,
          citations: mergedCitations,
          relatedImages,
          limitations,
          confidence: passages.length === 0 ? ('low' as const) : validated.data.confidence,
        },
        telemetry: {
          estimatedTokens: totalTokens,
          remainingBudget: Math.max(0, this.dailyTokenBudget - nextUsed),
          latencyMs: Date.now() - start,
        },
      };
    };

    for (let attempt = 0; attempt <= this.maxRetries; attempt++) {
      try {
        return await tryProvider(this.primaryAdapter, userPrompt);
      } catch (err) {
        lastError = err;
        if (err instanceof HttpError && err.statusCode === 502) {
          throw err;
        }
      }
    }

    if (
      input.allowExternalCloud &&
      this.cloudFallbackAdapter &&
      this.cloudFallbackAdapter.isConfigured()
    ) {
      try {
        return await tryProvider(this.cloudFallbackAdapter, redactSensitiveData(userPrompt));
      } catch (err) {
        lastError = err;
      }
    }

    throw new HttpError(
      503,
      `AI provider (${this.primaryAdapter.id}) is unavailable: ${
        lastError instanceof Error ? lastError.message : 'connection failed'
      }`,
    );
  }
}
