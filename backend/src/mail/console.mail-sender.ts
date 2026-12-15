import { Logger } from '@nestjs/common';
import { MailMessage, MailSender } from './mail-sender';

/**
 * Development only (refused in production by config validation). Prints the
 * message body so a developer can read the reset code. The recipient address is
 * not printed, to keep personal data out of logs.
 */
export class ConsoleMailSender implements MailSender {
  private readonly logger = new Logger('DevMail');

  send(message: MailMessage): Promise<void> {
    this.logger.log(`[development email] ${message.subject}\n${message.text}`);
    return Promise.resolve();
  }
}
