import type { Locale } from '../../src/application/common/locale.js';
import { TemplateNotFoundError } from '../../src/application/errors/template-not-found.error.js';
import type {
  RenderedEmail,
  RenderedSms,
  TemplateVariables,
} from '../../src/application/ports/rendered-message.js';
import { TemplateRenderer } from '../../src/application/ports/template-renderer.port.js';

/** Echoes the template and its variables, so that the tests can check what was sent. */
export class FakeTemplateRenderer extends TemplateRenderer {
  missing = false;

  async renderSms(
    template: string,
    locale: Locale,
    v: TemplateVariables,
  ): Promise<RenderedSms> {
    if (this.missing) throw new TemplateNotFoundError(template);
    return { locale, text: `${template}:${v.code}:${v.expiresInMinutes}` };
  }

  async renderEmail(
    template: string,
    locale: Locale,
    v: TemplateVariables,
  ): Promise<RenderedEmail> {
    if (this.missing) throw new TemplateNotFoundError(template);
    const text = `${template}:${v.code}:${v.expiresInMinutes}`;
    return { locale, subject: 'subject', text, html: `<p>${text}</p>` };
  }
}
