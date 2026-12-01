import type { Provider } from '@nestjs/common';
import { EmailSender } from '../../application/ports/email-sender.port.js';
import { SmsSender } from '../../application/ports/sms-sender.port.js';
import { SmtpEmailSender } from '../../infrastructure/email/smtp-email-sender.js';
import { ConsoleSmsSender } from '../../infrastructure/sms/console-sms-sender.js';
import { DisabledSmsSender } from '../../infrastructure/sms/disabled-sms-sender.js';
import { APP_CONFIG } from '../config/app-config.module.js';
import type { AppConfig } from '../config/env.schema.js';

/** SmsSender and EmailSender ports -> adapters chosen by the configuration. */
export const SENDER_PROVIDERS: Provider[] = [
  {
    // To plug a real SMS provider: add its adapter here (see application/ports/sms-sender.port.ts)
    provide: SmsSender,
    inject: [APP_CONFIG],
    useFactory: (config: AppConfig) =>
      config.SMS_PROVIDER === 'console'
        ? new ConsoleSmsSender()
        : new DisabledSmsSender(),
  },
  {
    provide: EmailSender,
    inject: [APP_CONFIG],
    useFactory: (config: AppConfig) =>
      new SmtpEmailSender({
        host: config.SMTP_HOST,
        port: config.SMTP_PORT,
        secure: config.SMTP_SECURE,
        user: config.SMTP_USER,
        password: config.SMTP_PASSWORD,
        from: config.SMTP_FROM,
      }),
  },
];
