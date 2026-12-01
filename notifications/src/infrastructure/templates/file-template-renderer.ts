import {
  DEFAULT_LOCALE,
  type Locale,
} from '../../application/common/locale.js';
import { TemplateNotFoundError } from '../../application/errors/template-not-found.error.js';
import type {
  RenderedEmail,
  RenderedSms,
  TemplateVariables,
} from '../../application/ports/rendered-message.js';
import { TemplateRenderer } from '../../application/ports/template-renderer.port.js';
import { interpolate, interpolateHtml } from './placeholder-interpolator.js';
import type { TemplateFileLoader } from './template-file-loader.js';

/**
 * Templates are files of the repository (auth spec 8.1):
 *   <template>/<locale>.sms.txt                        SMS
 *   <template>/<locale>.subject.txt | .txt | .html     e-mail
 * Requested locale first, then fr.
 */
export class FileTemplateRenderer extends TemplateRenderer {
  constructor(private readonly files: TemplateFileLoader) {
    super();
  }

  async renderSms(
    template: string,
    locale: Locale,
    variables: TemplateVariables,
  ): Promise<RenderedSms> {
    for (const candidate of fallbackChain(locale)) {
      const text = await this.files.load(template, `${candidate}.sms.txt`);
      if (text !== null)
        return { locale: candidate, text: interpolate(text, variables).trim() };
    }
    throw new TemplateNotFoundError(template);
  }

  async renderEmail(
    template: string,
    locale: Locale,
    variables: TemplateVariables,
  ): Promise<RenderedEmail> {
    for (const candidate of fallbackChain(locale)) {
      const [subject, text, html] = await Promise.all([
        this.files.load(template, `${candidate}.subject.txt`),
        this.files.load(template, `${candidate}.txt`),
        this.files.load(template, `${candidate}.html`),
      ]);
      if (subject !== null && text !== null && html !== null) {
        return {
          locale: candidate,
          subject: interpolate(subject, variables).trim(),
          text: interpolate(text, variables),
          html: interpolateHtml(html, variables),
        };
      }
    }
    throw new TemplateNotFoundError(template);
  }
}

function fallbackChain(locale: Locale): Locale[] {
  return locale === DEFAULT_LOCALE ? [locale] : [locale, DEFAULT_LOCALE];
}
