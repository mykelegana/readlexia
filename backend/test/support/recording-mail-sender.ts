import { MailMessage, MailSender } from '../../src/mail/mail-sender';

/** Records sent mail so tests can read the reset code. Can be told to fail. */
export class RecordingMailSender implements MailSender {
  readonly sent: MailMessage[] = [];
  failWith: Error | null = null;

  send(message: MailMessage): Promise<void> {
    if (this.failWith) return Promise.reject(this.failWith);
    this.sent.push(message);
    return Promise.resolve();
  }

  /** The 6-digit code in the latest email to this address, or null. */
  lastCodeFor(email: string): string | null {
    const message = [...this.sent].reverse().find((m) => m.to === email);
    const match = message ? /\b(\d{6})\b/.exec(message.text) : null;
    return match?.[1] ?? null;
  }

  countFor(email: string): number {
    return this.sent.filter((m) => m.to === email).length;
  }
}
