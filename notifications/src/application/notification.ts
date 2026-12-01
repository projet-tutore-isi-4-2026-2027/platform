export const CHANNELS = ['SMS', 'EMAIL'] as const;
export type Channel = (typeof CHANNELS)[number];

/** Supported template languages. Any other value falls back to fr. */
export const LOCALES = ['fr', 'en'] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = 'fr';

export type DeliveryStatus = 'SENT' | 'FAILED' | 'EXPIRED';

export function toLocale(value: string | null | undefined): Locale {
  const short = value?.trim().toLowerCase().slice(0, 2);
  return (LOCALES as readonly string[]).includes(short ?? '')
    ? (short as Locale)
    : DEFAULT_LOCALE;
}

/**
 * Templates, one per purpose (architecture 21.2, auth spec 8.1).
 * Their files are in notifications/templates/<template>/.
 */
export const TEMPLATES = {
  PHONE_SIGN_IN: 'verification-code.PHONE_SIGN_IN',
  EMAIL_VERIFICATION: 'verification-code.EMAIL_VERIFICATION',
} as const;
