import type { Channel, Locale } from '../notification.js';

export interface RenderedSms {
  readonly channel: 'SMS';
  readonly text: string;
  /** Locale actually used (fr when the requested one does not exist). */
  readonly locale: Locale;
}

export interface RenderedEmail {
  readonly channel: 'EMAIL';
  readonly subject: string;
  readonly text: string;
  readonly html: string;
  readonly locale: Locale;
}

export type RenderedMessage = RenderedSms | RenderedEmail;

/** A template is missing for every locale: programming error, the message goes to the .dlq. */
export class TemplateNotFoundError extends Error {
  constructor(readonly template: string) {
    super(`No template "${template}"`);
    this.name = 'TemplateNotFoundError';
  }
}

/** Fills a template (one per purpose and per locale) with its variables. */
export abstract class TemplateRenderer {
  /** @throws TemplateNotFoundError */
  abstract render(
    template: string,
    channel: Channel,
    locale: Locale,
    variables: Readonly<Record<string, string>>,
  ): Promise<RenderedMessage>;
}
