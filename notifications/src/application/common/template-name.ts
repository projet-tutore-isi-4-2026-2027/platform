/**
 * Templates, one per purpose (auth spec 8.1).
 * Their files are in notifications/templates/<template name>/.
 */
export const TemplateName = {
  PHONE_SIGN_IN: 'verification-code.PHONE_SIGN_IN',
  EMAIL_VERIFICATION: 'verification-code.EMAIL_VERIFICATION',
} as const;

export type TemplateName = (typeof TemplateName)[keyof typeof TemplateName];
