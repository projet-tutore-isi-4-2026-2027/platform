import { SendEmailVerificationCodeHandler } from './send-email-verification-code/send-email-verification-code.handler.js';
import { SendSmsVerificationCodeHandler } from './send-sms-verification-code/send-sms-verification-code.handler.js';

/** Every use case of the service: registered in the CommandBus by bootstrap/modules/notifications.module.ts. */
export const COMMAND_HANDLERS = [
  SendSmsVerificationCodeHandler,
  SendEmailVerificationCodeHandler,
];
