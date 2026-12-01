import type { Locale } from '../common/locale.js';

/** Result of a template for an SMS. `locale` is the one actually used (fr when the requested one is missing). */
export interface RenderedSms {
  readonly text: string;
  readonly locale: Locale;
}

/** Result of a template for an e-mail: subject, text part and HTML part. */
export interface RenderedEmail {
  readonly subject: string;
  readonly text: string;
  readonly html: string;
  readonly locale: Locale;
}

/** Values put in the {placeholders} of a template. */
export type TemplateVariables = Readonly<Record<string, string>>;
