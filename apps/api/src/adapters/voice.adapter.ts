export interface VoiceProviderAdapter {
  readonly id: string;
  isConfigured(): boolean;
  transcribe(uploadId: string | undefined, language: string): Promise<{ transcript: string }>;
  synthesize(text: string, language: string): Promise<{ audioFormat: string; durationMs: number }>;
}

/**
 * Speech-to-Text / Text-to-Speech provider boundary (Step 15).
 */
export class VoiceBoundaryAdapter implements VoiceProviderAdapter {
  readonly id = 'voice-provider-boundary';

  constructor(private readonly apiKey: string = '') {}

  isConfigured(): boolean {
    return Boolean(this.apiKey.trim());
  }

  async transcribe(): Promise<{ transcript: string }> {
    throw new Error('Speech-to-text provider is not configured');
  }

  async synthesize(): Promise<{ audioFormat: string; durationMs: number }> {
    throw new Error('Text-to-speech provider is not configured');
  }
}
