import type { AIGenerateRawResponse, AIGenerateRequest, AIProviderAdapter } from './ai.adapter.js';

/**
 * Gemini API cloud adapter (Step 12).
 * Used ONLY for explicitly assigned cloud tasks (external resource discovery / fallback)
 * after PII redaction and explicit learner consent.
 */
export class GeminiAdapter implements AIProviderAdapter {
  readonly id = 'gemini' as const;

  constructor(
    private readonly apiKey: string,
    readonly model: string = 'gemini-3.5-flash-lite',
  ) {}

  isConfigured(): boolean {
    return Boolean(this.apiKey.trim());
  }

  async generate(request: AIGenerateRequest): Promise<AIGenerateRawResponse> {
    if (!this.isConfigured()) {
      throw new Error('GEMINI_API_KEY is not configured');
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), request.timeoutMs);

    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${this.model}:generateContent?key=${encodeURIComponent(this.apiKey)}`;
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: request.systemPrompt }] },
          contents: [{ role: 'user', parts: [{ text: request.userPrompt }] }],
          generationConfig: {
            responseMimeType: 'application/json',
            maxOutputTokens: request.maxTokens,
            temperature: 0.2,
          },
        }),
      });

      if (!response.ok) {
        const errBody = (await response.json().catch(() => null)) as {
          error?: { message?: string };
        } | null;
        const detail = errBody?.error?.message ? ` - ${errBody.error.message}` : '';
        throw new Error(`Gemini API returned HTTP ${response.status}${detail}`);
      }

      const data = (await response.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      };
      const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!rawText) {
        throw new Error('Gemini API returned empty content');
      }

      return {
        provider: this.id,
        model: this.model,
        rawText,
      };
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        throw new Error(
          `Request timed out after ${Math.round(request.timeoutMs / 1000)}s — please try again`,
        );
      }
      throw err;
    } finally {
      clearTimeout(timer);
    }
  }
}
