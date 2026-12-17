/**
 * Transactional email adapter boundary (Step 05).
 * Real provider (Resend / SendGrid / AWS SES) is plugged in when EMAIL_PROVIDER_API_KEY is configured.
 */
export interface EmailMessage {
  to: string;
  subject: string;
  text: string;
}

export interface EmailAdapter {
  isConfigured(): boolean;
  send(message: EmailMessage): Promise<void>;
}

export class DevLogEmailAdapter implements EmailAdapter {
  constructor(private readonly apiKey: string) {}

  isConfigured(): boolean {
    return Boolean(this.apiKey.trim());
  }

  async send(message: EmailMessage): Promise<void> {
    if (!this.isConfigured()) {
      // Development/test boundary: never claim external email delivery without real credentials.
      if (process.env.NODE_ENV === 'development') {
        console.info(`[email-adapter:dev] To=${message.to} Subject="${message.subject}"`);
      }
      return;
    }
    throw new Error('Production email provider adapter not yet wired for configured API key');
  }
}
