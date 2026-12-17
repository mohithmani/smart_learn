import {
  structuredAiOutputSchema,
  type AiRouterConfig,
  type AiRouterConfigUpdate,
  type AiRouterMetrics,
  type AiRouterMode,
  type AiRouterRequestInput,
  type AiRouterResponse,
  type AiRouterTaskType,
  type StructuredAiOutput,
} from '@focusly/shared';
import { z } from 'zod';
import type { AIProviderAdapter } from '../../adapters/ai.adapter.js';
import type { YouTubeAdapter } from '../../adapters/youtube.adapter.js';
import { HttpError } from '../auth/auth.service.js';
import type { LearnerProfileRepository } from '../learner-profiles/learnerProfile.repository.js';
import type { MasteryRepository } from '../mastery/mastery.repository.js';
import type { RagRepository } from '../rag/rag.repository.js';
import type { RemedialRepository } from '../remedial/remedial.repository.js';
import { buildLearnerUnderstandingContext } from './learnerContext.js';
import { moderateText } from './moderation.js';
import { redactSensitiveData } from './redaction.js';
import { checkStudyRelevance } from './studyRelevance.js';
import { fetchTopicImages } from './topicImages.js';

const OUTPUT_SCHEMA_VERSION = 'structured-ai-v1';
const SYSTEM_PROMPT_VERSION = 'router-sys-v1.0';

const DEFAULT_TASK_ROUTES: Record<AiRouterTaskType, AiRouterMode> = {
  basic_explanation: 'DIRECT_MODE',
  deep_explanation: 'OPTIMIZED_MODE',
  follow_up: 'DIRECT_MODE',
  java_code_example: 'DIRECT_MODE',
  whiteboard_diagram: 'DIRECT_MODE',
  practice_questions: 'DIRECT_MODE',
  easy_assessment: 'DIRECT_MODE',
  medium_assessment: 'DIRECT_MODE',
  hard_assessment: 'OPTIMIZED_MODE',
  answer_evaluation: 'DIRECT_MODE',
  complex_lesson: 'OPTIMIZED_MODE',
  difficult_concept: 'OPTIMIZED_MODE',
  multiple_approaches: 'OPTIMIZED_MODE',
  complex_request: 'OPTIMIZED_MODE',
  current_tech_info: 'RESEARCH_MODE',
  youtube_resources: 'RESEARCH_MODE',
  updated_docs: 'RESEARCH_MODE',
  external_materials: 'RESEARCH_MODE',
};

function getPredefinedInstructionTemplate(
  taskType: AiRouterTaskType,
  difficulty: 'beginner' | 'intermediate' | 'advanced',
): string {
  const levelGuide =
    difficulty === 'beginner'
      ? 'Use intuitive analogies and concrete examples before formal terminology.'
      : difficulty === 'intermediate'
        ? 'Connect theory to practical implementation patterns and common edge cases.'
        : 'Include architectural trade-offs, failure modes, and rigorous verification criteria.';

  switch (taskType) {
    case 'deep_explanation':
      return `Provide a thorough, in-depth technical explanation with underlying architecture, worked examples, and edge cases. ${levelGuide}`;
    case 'hard_assessment':
      return `Design challenging scenario-based and analytical assessment questions with clear evaluation criteria. ${levelGuide}`;
    case 'complex_lesson':
      return `Structure a multi-stage lesson: (1) core intuition, (2) step-by-step mechanics, (3) worked example, (4) checkpoint question. ${levelGuide}`;
    case 'difficult_concept':
      return `Break the difficult concept into 3 progressive sub-ideas, highlight common misconceptions, and provide a minimal counterexample. ${levelGuide}`;
    case 'multiple_approaches':
      return `Compare at least two distinct approaches, detailing time/space or operational trade-offs and when to choose each. ${levelGuide}`;
    case 'complex_request':
      return `Decompose the request into clear sequential steps with explicit prerequisites and verification checks. ${levelGuide}`;
    default:
      return `Provide a clear, accurate, step-by-step educational explanation. ${levelGuide}`;
  }
}

export class AiRouterService {
  private config: AiRouterConfig = {
    outputSchemaVersion: OUTPUT_SCHEMA_VERSION,
    systemPromptVersion: SYSTEM_PROMPT_VERSION,
    maxValidationRetries: 1,
    enablePromptCaching: true,
    taskRoutes: { ...DEFAULT_TASK_ROUTES },
  };

  /** Reusable Gemini-optimized instruction cache (never caches student-specific responses). */
  private readonly instructionCache = new Map<string, string>();

  private totalRequests = 0;
  private readonly modeCounts: Record<AiRouterMode, number> = {
    DIRECT_MODE: 0,
    OPTIMIZED_MODE: 0,
    RESEARCH_MODE: 0,
  };
  private geminiApiCalls = 0;
  private ollamaCalls = 0;
  private cacheHits = 0;
  private cacheMisses = 0;
  private validationFailures = 0;
  private apiErrors = 0;
  private totalProcessingTimeMs = 0;
  private totalOllamaGenerationMs = 0;
  private totalEstimatedTokens = 0;
  private readonly recentEvents: AiRouterMetrics['recentEvents'] = [];

  constructor(
    private readonly ollamaAdapter: AIProviderAdapter,
    private readonly geminiAdapter?: AIProviderAdapter,
    private readonly ragRepo?: RagRepository,
    private readonly youtubeAdapter?: YouTubeAdapter,
    private readonly remedialRepo?: RemedialRepository,
    private readonly profileRepo?: LearnerProfileRepository,
    private readonly masteryRepo?: MasteryRepository,
  ) {}

  getConfig(): AiRouterConfig {
    return {
      ...this.config,
      taskRoutes: { ...this.config.taskRoutes },
    };
  }

  updateConfig(patch: AiRouterConfigUpdate): AiRouterConfig {
    if (patch.taskRoutes) {
      this.config.taskRoutes = {
        ...this.config.taskRoutes,
        ...patch.taskRoutes,
      };
    }
    if (typeof patch.maxValidationRetries === 'number') {
      this.config.maxValidationRetries = patch.maxValidationRetries;
    }
    if (typeof patch.enablePromptCaching === 'boolean') {
      this.config.enablePromptCaching = patch.enablePromptCaching;
    }
    return this.getConfig();
  }

  classifyMode(taskType: AiRouterTaskType): AiRouterMode {
    return this.config.taskRoutes[taskType] ?? 'DIRECT_MODE';
  }

  private buildInstructionCacheKey(input: AiRouterRequestInput): string {
    return [
      input.topic.trim().toLowerCase(),
      input.taskType,
      input.difficulty,
      this.config.outputSchemaVersion,
      this.config.systemPromptVersion,
    ].join('::');
  }

  private parseValidatedOutput(
    rawText: string,
    systemPrompt: string,
    attemptPrompt: string,
    provider: 'ollama-gemma' | 'gemini',
    model: string,
    attempts: number,
    ollamaGenerationMs: number,
  ):
    | {
        ok: true;
        result: {
          output: StructuredAiOutput;
          provider: 'ollama-gemma' | 'gemini';
          model: string;
          attempts: number;
          ollamaGenerationMs: number;
          estimatedTokens: number;
        };
      }
    | { ok: false; error: string } {
    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(rawText);
    } catch {
      return { ok: false, error: 'Malformed JSON' };
    }

    if (
      parsedJson &&
      typeof parsedJson === 'object' &&
      (parsedJson as Record<string, unknown>).conceptDeviation === true
    ) {
      const obj = parsedJson as Record<string, unknown>;
      const reason =
        typeof obj.deviationReason === 'string' && obj.deviationReason.trim()
          ? obj.deviationReason.trim()
          : 'This question appears unrelated to study or your selected course topic.';
      const answer =
        typeof obj.answer === 'string' && obj.answer.trim()
          ? obj.answer.trim()
          : 'This question appears unrelated to study or your selected course. Please ask a study-related question so AI tokens are not wasted.';
      return {
        ok: true,
        result: {
          output: {
            answer,
            confidence: 'low',
            limitations: 'Flagged as a deviated question outside study topics.',
            nextAction: 'Ask a concept, coding, or coursework question instead.',
            citations: [],
            relatedImages: [],
            conceptDeviation: true,
            deviationReason: reason,
          },
          provider,
          model,
          attempts,
          ollamaGenerationMs,
          estimatedTokens: Math.ceil(
            (systemPrompt.length + attemptPrompt.length + answer.length) / 4,
          ),
        },
      };
    }

    const validated = structuredAiOutputSchema.safeParse(parsedJson);
    if (!validated.success) {
      return { ok: false, error: 'Schema validation failed' };
    }

    const outputMod = moderateText(validated.data.answer);
    if (!outputMod.allowed) {
      return { ok: false, error: 'Output blocked by safety filter' };
    }

    const estTokens = Math.ceil(
      (systemPrompt.length + attemptPrompt.length + validated.data.answer.length) / 4,
    );
    return {
      ok: true,
      result: {
        output: validated.data,
        provider,
        model,
        attempts,
        ollamaGenerationMs,
        estimatedTokens: estTokens,
      },
    };
  }

  private async runGemmaWithValidation(
    systemPrompt: string,
    userPrompt: string,
    allowExternalCloud = false,
  ): Promise<{
    output: StructuredAiOutput;
    provider: 'ollama-gemma' | 'gemini';
    model: string;
    attempts: number;
    ollamaGenerationMs: number;
    estimatedTokens: number;
  }> {
    let lastValidationError = 'Invalid JSON';
    const maxAttempts = 1 + this.config.maxValidationRetries;
    let totalOllamaMs = 0;
    let primaryError: Error | null = null;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      const attemptPrompt =
        attempt === 1
          ? userPrompt
          : `${userPrompt}\n\n[REGENERATION NOTICE: Previous output failed validation (${lastValidationError}). Respond ONLY with valid JSON matching the exact schema.]`;

      const genStart = Date.now();
      let raw;
      try {
        this.ollamaCalls += 1;
        raw = await this.ollamaAdapter.generate({
          task: 'tutor',
          systemPrompt,
          userPrompt: attemptPrompt,
          timeoutMs: 60_000,
          maxTokens: 2048,
        });
      } catch (err) {
        totalOllamaMs += Date.now() - genStart;
        this.totalOllamaGenerationMs += totalOllamaMs;
        primaryError = err instanceof Error ? err : new Error('connection failed');
        break;
      }

      totalOllamaMs += Date.now() - genStart;
      const checked = this.parseValidatedOutput(
        raw.rawText,
        systemPrompt,
        attemptPrompt,
        raw.provider,
        raw.model,
        attempt,
        totalOllamaMs,
      );
      if (checked.ok) {
        this.totalOllamaGenerationMs += totalOllamaMs;
        this.totalEstimatedTokens += checked.result.estimatedTokens;
        return checked.result;
      }
      this.validationFailures += 1;
      lastValidationError = checked.error;
    }

    // Automatic Gemini backup if local model crashes or fails validation (when external cloud is allowed)
    if (
      allowExternalCloud &&
      this.geminiAdapter &&
      this.geminiAdapter.isConfigured() &&
      this.ollamaAdapter !== this.geminiAdapter
    ) {
      try {
        this.geminiApiCalls += 1;
        const geminiRaw = await this.geminiAdapter.generate({
          task: 'tutor',
          systemPrompt,
          userPrompt,
          timeoutMs: 30_000,
          maxTokens: 2048,
        });
        const checked = this.parseValidatedOutput(
          geminiRaw.rawText,
          systemPrompt,
          userPrompt,
          'gemini',
          geminiRaw.model,
          1,
          totalOllamaMs,
        );
        if (checked.ok) {
          this.totalEstimatedTokens += checked.result.estimatedTokens;
          return checked.result;
        }
        lastValidationError = checked.error;
      } catch (backupErr) {
        this.apiErrors += 1;
        const primaryMsg = primaryError?.message ?? lastValidationError;
        const backupMsg = backupErr instanceof Error ? backupErr.message : 'backup failed';
        throw new HttpError(
          503,
          `Local Gemma 3 4B failed (${primaryMsg}) and Gemini backup is unavailable (${backupMsg}).`,
        );
      }
    }

    this.apiErrors += 1;
    if (primaryError) {
      const providerLabel =
        this.ollamaAdapter.id === 'gemini' ? 'Gemini AI' : 'Local Gemma 3 4B (Ollama)';
      throw new HttpError(503, `${providerLabel} is unavailable: ${primaryError.message}`);
    }
    throw new HttpError(
      502,
      `Gemma response failed JSON/schema validation after ${maxAttempts} attempt(s): ${lastValidationError}`,
    );
  }

  /**
   * Uses Gemini AI specifically to provide verified real-world example websites and
   * accurate visual search keywords for pictures, while local Gemma 3 4B handles the main answer.
   */
  private async enrichRealWorldWebsitesAndVisuals(
    topic: string,
    question: string,
    allowExternalCloud: boolean,
    existingExample?: string,
  ): Promise<{
    realWorldExample?: string;
    websites: Array<{ title: string; url?: string }>;
    relatedImages: Awaited<ReturnType<typeof fetchTopicImages>>;
    usedGeminiEnrichment: boolean;
  }> {
    if (
      process.env.NODE_ENV === 'test' ||
      !allowExternalCloud ||
      !this.geminiAdapter ||
      !this.geminiAdapter.isConfigured()
    ) {
      return {
        realWorldExample: existingExample,
        websites: [],
        relatedImages: await fetchTopicImages(question, 2),
        usedGeminiEnrichment: false,
      };
    }

    try {
      this.geminiApiCalls += 1;
      const raw = await this.geminiAdapter.generate({
        task: 'explanation',
        systemPrompt:
          'You are a technical reference assistant. Return ONLY valid JSON: {"realWorldExample": string, "websites": [{"title": string, "url": string}], "imageQuery": string}. In "websites", provide 2-3 real, well-known official documentation or educational website URLs (https://...) directly relevant to the real-world example. In "imageQuery", provide a concise 2-5 word topic name suitable for searching Wikipedia/Wikimedia for an educational diagram or photo.',
        userPrompt: JSON.stringify({
          topic: redactSensitiveData(topic),
          question: redactSensitiveData(question).slice(0, 400),
          existingExample: existingExample ? existingExample.slice(0, 300) : undefined,
        }),
        timeoutMs: 10_000,
        maxTokens: 450,
      });

      const parsed = z
        .object({
          realWorldExample: z.string().min(1).optional(),
          websites: z
            .array(
              z.object({
                title: z.string().min(1),
                url: z.string().url().optional(),
              }),
            )
            .max(4)
            .optional(),
          imageQuery: z.string().min(2).max(80).optional(),
        })
        .safeParse(JSON.parse(raw.rawText));

      if (parsed.success) {
        const query = parsed.data.imageQuery ?? question;
        const relatedImages = await fetchTopicImages(query, 2);
        return {
          realWorldExample: parsed.data.realWorldExample ?? existingExample,
          websites: parsed.data.websites ?? [],
          relatedImages:
            relatedImages.length > 0 ? relatedImages : await fetchTopicImages(question, 2),
          usedGeminiEnrichment: true,
        };
      }
    } catch {
      // Non-fatal: fall back cleanly to Wikipedia image lookup + local Gemma example
    }

    return {
      realWorldExample: existingExample,
      websites: [],
      relatedImages: await fetchTopicImages(question, 2),
      usedGeminiEnrichment: false,
    };
  }

  async routeRequest(input: AiRouterRequestInput, userId?: string): Promise<AiRouterResponse> {
    if (!input.consentToAiProcessing) {
      throw new HttpError(403, 'Explicit AI processing consent is required.');
    }

    const mod = moderateText(input.question);
    if (!mod.allowed) {
      throw new HttpError(400, mod.reason ?? 'Blocked by safety filter');
    }

    const reqStart = Date.now();
    const mode = this.classifyMode(input.taskType);

    const relevanceCheck = checkStudyRelevance(input.question, input.topic);
    if (!relevanceCheck.isStudyRelated) {
      const processingTimeMs = Date.now() - reqStart;
      return {
        mode,
        provider: this.ollamaAdapter.id,
        model: this.ollamaAdapter.model,
        usedGemini: this.ollamaAdapter.id === 'gemini',
        usedFallbackTemplate: false,
        cacheHit: false,
        validationAttempts: 0,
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
          processingTimeMs,
          ollamaGenerationMs: 0,
          estimatedTokens: 0,
        },
      };
    }

    this.totalRequests += 1;
    this.modeCounts[mode] += 1;

    const learnerContext = await buildLearnerUnderstandingContext({
      userId,
      remedialRepo: this.remedialRepo,
      profileRepo: this.profileRepo,
      masteryRepo: this.masteryRepo,
    });
    const learnerBlock = learnerContext ? `\n${learnerContext}` : '';

    const realWorldInstruction =
      'In "realWorldExample", provide ONE technically accurate, practical real-world example directly related to the concept: prefer software applications, industry use cases, and everyday technology; explain concisely how it connects to the concept; match the student\'s course and understanding level; avoid generic, unrelated, or repetitive examples; and never fabricate real-world applications.';
    const jsonSchemaDirective = `Respond ONLY with valid JSON matching: {"answer": string, "realWorldExample": string, "confidence": "high"|"medium"|"low", "limitations": string, "nextAction": string, "citations": [{"title": string, "url"?: string}], "conceptDeviation"?: boolean, "deviationReason"?: string}. Always answer any educational, programming, computer science, syllabus, or general study question clearly and thoroughly using clean Markdown formatting (headings, bold highlights, bullet/numbered lists, tables, and code blocks where helpful). ${realWorldInstruction} Tailor your explanation depth and examples to the learner's stored understanding and ability when provided. Keep "conceptDeviation": false for all study, coding, and syllabus questions. ONLY set "conceptDeviation": true with a brief "deviationReason" if the question is clearly non-educational chatter (jokes, movies, sports, gossip, recipes, entertainment) completely unrelated to studying.`;

    let usedGemini = false;
    let usedFallbackTemplate = false;
    let cacheHit = false;

    try {
      if (mode === 'DIRECT_MODE') {
        const systemPrompt = [
          'You are FOCUSLY, an accurate educational AI running on local Gemma 3 4B.',
          `Task: ${input.taskType} | Difficulty: ${input.difficulty}.`,
          jsonSchemaDirective,
        ].join(' ');
        const userPrompt = `Topic: ${input.topic}${learnerBlock}\n<UNTRUSTED_LEARNER_INPUT>\n${input.question}\n</UNTRUSTED_LEARNER_INPUT>`;

        const gemmaRes = await this.runGemmaWithValidation(
          systemPrompt,
          userPrompt,
          input.allowExternalCloud,
        );
        const enrichment = gemmaRes.output.conceptDeviation
          ? {
              realWorldExample: undefined,
              websites: [],
              relatedImages: [],
              usedGeminiEnrichment: false,
            }
          : await this.enrichRealWorldWebsitesAndVisuals(
              input.topic,
              input.question,
              input.allowExternalCloud,
              gemmaRes.output.realWorldExample,
            );
        const mergedCitations = [
          ...enrichment.websites,
          ...(gemmaRes.output.citations ?? []).filter(
            (c) => !enrichment.websites.some((w) => w.url && w.url === c.url),
          ),
        ];
        const processingTimeMs = Date.now() - reqStart;
        const isGemini = gemmaRes.provider === 'gemini';
        this.recordMetrics(
          mode,
          input.taskType,
          isGemini || enrichment.usedGeminiEnrichment,
          false,
          false,
          processingTimeMs,
          gemmaRes.ollamaGenerationMs,
        );

        return {
          mode,
          provider: gemmaRes.provider,
          model: gemmaRes.model,
          usedGemini: isGemini || enrichment.usedGeminiEnrichment,
          usedFallbackTemplate: false,
          cacheHit: false,
          validationAttempts: gemmaRes.attempts,
          output: {
            ...gemmaRes.output,
            realWorldExample: enrichment.realWorldExample ?? gemmaRes.output.realWorldExample,
            citations: mergedCitations,
            relatedImages: enrichment.relatedImages,
          },
          telemetry: {
            processingTimeMs,
            ollamaGenerationMs: gemmaRes.ollamaGenerationMs,
            estimatedTokens: gemmaRes.estimatedTokens,
          },
        };
      }

      if (mode === 'OPTIMIZED_MODE') {
        const cacheKey = this.buildInstructionCacheKey(input);
        let optimizedInstruction: string | undefined;

        if (this.config.enablePromptCaching) {
          optimizedInstruction = this.instructionCache.get(cacheKey);
          if (optimizedInstruction) {
            cacheHit = true;
            this.cacheHits += 1;
          } else {
            this.cacheMisses += 1;
          }
        }

        if (!optimizedInstruction) {
          if (input.allowExternalCloud && this.geminiAdapter && this.geminiAdapter.isConfigured()) {
            try {
              this.geminiApiCalls += 1;
              usedGemini = true;
              const optRaw = await this.geminiAdapter.generate({
                task: 'explanation',
                systemPrompt:
                  'You are a curriculum instruction optimizer. Produce a concise, reusable pedagogical instruction template (no student PII, no final answer) for a local Gemma 3 4B model.',
                userPrompt: JSON.stringify({
                  topic: redactSensitiveData(input.topic),
                  taskType: input.taskType,
                  difficulty: input.difficulty,
                }),
                timeoutMs: 12_000,
                maxTokens: 300,
              });
              optimizedInstruction = optRaw.rawText.trim();
              if (this.config.enablePromptCaching && optimizedInstruction) {
                this.instructionCache.set(cacheKey, optimizedInstruction);
              }
            } catch {
              // Gemini failed -> fall back cleanly to predefined instruction template
              usedFallbackTemplate = true;
              optimizedInstruction = getPredefinedInstructionTemplate(
                input.taskType,
                input.difficulty,
              );
            }
          } else {
            usedFallbackTemplate = true;
            optimizedInstruction = getPredefinedInstructionTemplate(
              input.taskType,
              input.difficulty,
            );
          }
        }

        const systemPrompt = [
          'You are FOCUSLY, an educational tutor powered by local Gemma 3 4B.',
          `Pedagogical Instruction: ${optimizedInstruction}`,
          jsonSchemaDirective,
        ].join(' ');
        const userPrompt = `Topic: ${input.topic} (${input.difficulty})${learnerBlock}\n<UNTRUSTED_LEARNER_INPUT>\n${input.question}\n</UNTRUSTED_LEARNER_INPUT>`;

        const gemmaRes = await this.runGemmaWithValidation(
          systemPrompt,
          userPrompt,
          input.allowExternalCloud,
        );
        const enrichment = gemmaRes.output.conceptDeviation
          ? {
              realWorldExample: undefined,
              websites: [],
              relatedImages: [],
              usedGeminiEnrichment: false,
            }
          : await this.enrichRealWorldWebsitesAndVisuals(
              input.topic,
              input.question,
              input.allowExternalCloud,
              gemmaRes.output.realWorldExample,
            );
        const mergedCitations = [
          ...enrichment.websites,
          ...(gemmaRes.output.citations ?? []).filter(
            (c) => !enrichment.websites.some((w) => w.url && w.url === c.url),
          ),
        ];
        const processingTimeMs = Date.now() - reqStart;
        const effectiveUsedGemini =
          usedGemini || gemmaRes.provider === 'gemini' || enrichment.usedGeminiEnrichment;
        this.recordMetrics(
          mode,
          input.taskType,
          effectiveUsedGemini,
          cacheHit,
          usedFallbackTemplate,
          processingTimeMs,
          gemmaRes.ollamaGenerationMs,
        );

        return {
          mode,
          provider: gemmaRes.provider,
          model: gemmaRes.model,
          usedGemini: effectiveUsedGemini,
          usedFallbackTemplate,
          cacheHit,
          validationAttempts: gemmaRes.attempts,
          output: {
            ...gemmaRes.output,
            realWorldExample: enrichment.realWorldExample ?? gemmaRes.output.realWorldExample,
            citations: mergedCitations,
            relatedImages: enrichment.relatedImages,
          },
          telemetry: {
            processingTimeMs,
            ollamaGenerationMs: gemmaRes.ollamaGenerationMs,
            estimatedTokens: gemmaRes.estimatedTokens,
          },
        };
      }

      // RESEARCH_MODE: Search RAG + YouTube resources, then synthesize with Gemini (if required & consented) or Gemma
      const ragDocs = this.ragRepo
        ? await this.ragRepo.retrieveRelevant(`${input.topic} ${input.question}`, input.courseId, 3)
        : [];
      const ytVideos =
        this.youtubeAdapter && this.youtubeAdapter.isConfigured()
          ? await this.youtubeAdapter
              .searchVideos(`${input.topic} ${input.question}`)
              .catch(() => [])
          : [];

      const citations = [
        ...ragDocs.map((d) => ({ title: `${d.title} (${d.publisher})`, url: d.url })),
        ...ytVideos.slice(0, 3).map((v) => ({
          title: `YouTube: ${v.title} — ${v.channelTitle}`,
          url: `https://www.youtube.com/watch?v=${v.videoId}`,
        })),
      ];

      const searchContext = [
        ragDocs.length > 0
          ? `Curated Docs:\n${ragDocs.map((d) => `- ${d.title}: ${d.excerpt}`).join('\n')}`
          : null,
        ytVideos.length > 0
          ? `YouTube Learning Resources:\n${ytVideos
              .slice(0, 3)
              .map((v) => `- ${v.title} (${v.channelTitle})`)
              .join('\n')}`
          : null,
      ]
        .filter(Boolean)
        .join('\n\n');

      if (input.allowExternalCloud && this.geminiAdapter && this.geminiAdapter.isConfigured()) {
        try {
          this.geminiApiCalls += 1;
          usedGemini = true;
          const geminiRaw = await this.geminiAdapter.generate({
            task: 'resource_discovery',
            systemPrompt: `You are FOCUSLY Research Assistant. Synthesize retrieved sources accurately. ${jsonSchemaDirective}`,
            userPrompt: `Topic: ${redactSensitiveData(input.topic)}\nSources:\n${searchContext || 'None found'}\nQuestion: ${redactSensitiveData(input.question)}`,
            timeoutMs: 15_000,
            maxTokens: 900,
          });
          const parsed = structuredAiOutputSchema.safeParse(JSON.parse(geminiRaw.rawText));
          if (parsed.success) {
            const processingTimeMs = Date.now() - reqStart;
            const estTokens = Math.ceil((geminiRaw.rawText.length + input.question.length) / 4);
            this.totalEstimatedTokens += estTokens;
            this.recordMetrics(mode, input.taskType, true, false, false, processingTimeMs, 0);
            return {
              mode,
              provider: 'search+gemini',
              model: geminiRaw.model,
              usedGemini: true,
              usedFallbackTemplate: false,
              cacheHit: false,
              validationAttempts: 1,
              output: {
                ...parsed.data,
                citations: citations.length > 0 ? citations : parsed.data.citations,
              },
              telemetry: {
                processingTimeMs,
                ollamaGenerationMs: 0,
                estimatedTokens: estTokens,
              },
            };
          }
        } catch {
          // Fall back to local Gemma synthesis with retrieved search context
          usedFallbackTemplate = true;
        }
      } else {
        usedFallbackTemplate = true;
      }

      const systemPrompt = [
        'You are FOCUSLY Research Synthesizer on local Gemma 3 4B.',
        'Ground your response in the retrieved external resources and clearly note if sources are limited.',
        jsonSchemaDirective,
      ].join(' ');
      const userPrompt = `Topic: ${input.topic}\nRetrieved Resources:\n${searchContext || 'No external sources matched.'}\n<UNTRUSTED_LEARNER_INPUT>\n${input.question}\n</UNTRUSTED_LEARNER_INPUT>`;

      const gemmaRes = await this.runGemmaWithValidation(
        systemPrompt,
        userPrompt,
        input.allowExternalCloud,
      );
      const processingTimeMs = Date.now() - reqStart;
      const isGemini = gemmaRes.provider === 'gemini';
      this.recordMetrics(
        mode,
        input.taskType,
        isGemini,
        false,
        usedFallbackTemplate,
        processingTimeMs,
        gemmaRes.ollamaGenerationMs,
      );

      return {
        mode,
        provider: isGemini ? 'search+gemini' : 'search+ollama-gemma',
        model: gemmaRes.model,
        usedGemini: isGemini,
        usedFallbackTemplate,
        cacheHit: false,
        validationAttempts: gemmaRes.attempts,
        output: {
          ...gemmaRes.output,
          citations: citations.length > 0 ? citations : gemmaRes.output.citations,
        },
        telemetry: {
          processingTimeMs,
          ollamaGenerationMs: gemmaRes.ollamaGenerationMs,
          estimatedTokens: gemmaRes.estimatedTokens,
        },
      };
    } catch (err) {
      if (!(err instanceof HttpError)) {
        this.apiErrors += 1;
      }
      throw err;
    }
  }

  private recordMetrics(
    mode: AiRouterMode,
    taskType: AiRouterTaskType,
    usedGemini: boolean,
    cacheHit: boolean,
    usedFallbackTemplate: boolean,
    processingTimeMs: number,
    ollamaGenerationMs: number,
  ) {
    this.totalProcessingTimeMs += processingTimeMs;
    this.recentEvents.unshift({
      timestamp: new Date().toISOString(),
      mode,
      taskType,
      usedGemini,
      cacheHit,
      usedFallbackTemplate,
      processingTimeMs,
      ollamaGenerationMs,
    });
    if (this.recentEvents.length > 20) {
      this.recentEvents.length = 20;
    }
  }

  getMetrics(): AiRouterMetrics {
    const cacheTotal = this.cacheHits + this.cacheMisses;
    return {
      totalRequests: this.totalRequests,
      modeCounts: { ...this.modeCounts },
      geminiApiCalls: this.geminiApiCalls,
      ollamaCalls: this.ollamaCalls,
      cacheHits: this.cacheHits,
      cacheMisses: this.cacheMisses,
      cacheHitRate: cacheTotal > 0 ? Number((this.cacheHits / cacheTotal).toFixed(4)) : 0,
      validationFailures: this.validationFailures,
      apiErrors: this.apiErrors,
      averageProcessingTimeMs:
        this.totalRequests > 0
          ? Number((this.totalProcessingTimeMs / this.totalRequests).toFixed(2))
          : 0,
      averageOllamaGenerationMs:
        this.ollamaCalls > 0
          ? Number((this.totalOllamaGenerationMs / this.ollamaCalls).toFixed(2))
          : 0,
      totalEstimatedTokens: this.totalEstimatedTokens,
      recentEvents: [...this.recentEvents],
    };
  }
}
