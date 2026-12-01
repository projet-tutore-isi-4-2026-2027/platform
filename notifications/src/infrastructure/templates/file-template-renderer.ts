import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import {
  DEFAULT_LOCALE,
  type Channel,
  type Locale,
} from '../../application/notification.js';
import {
  TemplateNotFoundError,
  TemplateRenderer,
  type RenderedMessage,
} from '../../application/ports/template-renderer.port.js';

/**
 * Templates are files of the repository (auth spec 8.1), not data in the database:
 *   templates/<template>/<locale>.sms.txt                      SMS
 *   templates/<template>/<locale>.subject.txt|.txt|.html       e-mail (subject, text part, HTML part)
 * Placeholders: {name}. In the HTML part, values are HTML-escaped.
 * Missing locale: falls back to fr. Missing in fr too: TemplateNotFoundError.
 */
export class FileTemplateRenderer extends TemplateRenderer {
  private readonly cache = new Map<string, string | null>();

  constructor(private readonly directory: string) {
    super();
  }

  async render(
    template: string,
    channel: Channel,
    locale: Locale,
    variables: Readonly<Record<string, string>>,
  ): Promise<RenderedMessage> {
    for (const candidate of locale === DEFAULT_LOCALE
      ? [locale]
      : [locale, DEFAULT_LOCALE]) {
      if (channel === 'SMS') {
        const text = await this.file(template, `${candidate}.sms.txt`);
        if (text !== null)
          return {
            channel,
            locale: candidate,
            text: fill(text, variables, false).trim(),
          };
      } else {
        const [subject, text, html] = await Promise.all([
          this.file(template, `${candidate}.subject.txt`),
          this.file(template, `${candidate}.txt`),
          this.file(template, `${candidate}.html`),
        ]);
        if (subject !== null && text !== null && html !== null) {
          return {
            channel,
            locale: candidate,
            subject: fill(subject, variables, false).trim(),
            text: fill(text, variables, false),
            html: fill(html, variables, true),
          };
        }
      }
    }
    throw new TemplateNotFoundError(template);
  }

  private async file(template: string, name: string): Promise<string | null> {
    if (!/^[\w.-]+$/.test(template)) return null; // never a path coming from a message
    const path = join(this.directory, template, name);
    if (!this.cache.has(path)) {
      this.cache.set(path, await readFile(path, 'utf8').catch(() => null));
    }
    return this.cache.get(path) ?? null;
  }
}

function fill(
  content: string,
  variables: Readonly<Record<string, string>>,
  html: boolean,
): string {
  return content.replace(/\{(\w+)\}/g, (placeholder, name: string) => {
    const value = variables[name];
    if (value === undefined) return placeholder;
    return html ? escapeHtml(value) : value;
  });
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
