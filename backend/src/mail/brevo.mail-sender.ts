import { MailMessage, MailSender } from './mail-sender';

export const BREVO_ENDPOINT = 'https://api.brevo.com/v3/smtp/email';
const TIMEOUT_MS = 10_000;

export interface BrevoOptions {
  apiKey: string;
  fromEmail: string;
  fromName: string;
}

export type FetchFn = (input: string, init: RequestInit) => Promise<Response>;

/**
 * Brevo transactional email over its HTTP API (Railway's Hobby plan blocks SMTP).
 * Errors never include the recipient address.
 */
export class BrevoMailSender implements MailSender {
  constructor(
    private readonly options: BrevoOptions,
    private readonly fetchFn: FetchFn = (input, init) => fetch(input, init),
  ) {}

  async send(message: MailMessage): Promise<void> {
    const response = await this.fetchFn(BREVO_ENDPOINT, {
      method: 'POST',
      headers: {
        'api-key': this.options.apiKey,
        'content-type': 'application/json',
        accept: 'application/json',
      },
      body: JSON.stringify({
        sender: { email: this.options.fromEmail, name: this.options.fromName },
        to: [{ email: message.to }],
        subject: message.subject,
        textContent: message.text,
        ...(message.html !== undefined && { htmlContent: message.html }),
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) {
      throw new Error(`Brevo rejected the email (HTTP ${response.status})`);
    }
  }
}
