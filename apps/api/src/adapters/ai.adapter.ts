import type { AiTaskType } from '@focusly/shared';

export type AIProviderId = 'ollama-gemma' | 'gemini';

export interface AIGenerateRequest {
  task: AiTaskType | 'resource_discovery' | 'diagnostic_question' | 'grading_rubric';
  systemPrompt: string;
  userPrompt: string;
  timeoutMs: number;
  maxTokens: number;
}

export interface AIGenerateRawResponse {
  provider: AIProviderId;
  model: string;
  rawText: string;
}

export interface AIProviderAdapter {
  readonly id: AIProviderId;
  readonly model: string;
  isConfigured(): boolean;
  generate(request: AIGenerateRequest): Promise<AIGenerateRawResponse>;
}

/**
 * Local Gemma 3 4B adapter via Ollama HTTP API (/api/generate).
 */
export class OllamaGemmaAdapter implements AIProviderAdapter {
  readonly id: AIProviderId = 'ollama-gemma';

  constructor(
    private readonly baseUrl: string,
    readonly model: string = 'gemma3:4b',
  ) {}

  isConfigured(): boolean {
    return Boolean(this.baseUrl.trim());
  }

  async generate(request: AIGenerateRequest): Promise<AIGenerateRawResponse> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), request.timeoutMs);

    try {
      const response = await fetch(`${this.baseUrl.replace(/\/$/, '')}/api/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          model: this.model,
          system: request.systemPrompt,
          prompt: request.userPrompt,
          format: 'json',
          stream: false,
          options: {
            num_predict: request.maxTokens,
            temperature: 0.3,
          },
        }),
      });

      if (!response.ok) {
        throw new Error(`Ollama returned HTTP ${response.status}`);
      }

      const data = (await response.json()) as { response?: string };
      if (!data.response) {
        throw new Error('Ollama returned an empty response');
      }

      return {
        provider: this.id,
        model: this.model,
        rawText: data.response,
      };
    } finally {
      clearTimeout(timer);
    }
  }
}
