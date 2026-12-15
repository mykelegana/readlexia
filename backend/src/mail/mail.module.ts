import { Module } from '@nestjs/common';
import { APP_CONFIG, AppConfig } from '../config/app-config';
import { BrevoMailSender } from './brevo.mail-sender';
import { ConsoleMailSender } from './console.mail-sender';
import { MAIL_SENDER, MailSender } from './mail-sender';

@Module({
  providers: [
    {
      provide: MAIL_SENDER,
      inject: [APP_CONFIG],
      useFactory: (config: AppConfig): MailSender => {
        if (config.mail.provider === 'brevo') {
          if (config.mail.brevoApiKey === null) {
            throw new Error('BREVO_API_KEY is required when MAIL_PROVIDER=brevo');
          }
          return new BrevoMailSender({
            apiKey: config.mail.brevoApiKey,
            fromEmail: config.mail.fromEmail,
            fromName: config.mail.fromName,
          });
        }
        return new ConsoleMailSender();
      },
    },
  ],
  exports: [MAIL_SENDER],
})
export class MailModule {}
