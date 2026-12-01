import type { Locale } from '../common/locale.js';
import type {
  RenderedEmail,
  RenderedSms,
  TemplateVariables,
} from './rendered-message.js';

/** Fills a template (one per purpose and per locale, fr fallback) with its variables. */
export abstract class TemplateRenderer {
  /** @throws TemplateNotFoundError */
  abstract renderSms(
    template: string,
    locale: Locale,
    variables: TemplateVariables,
  ): Promise<RenderedSms>;

  /** @throws TemplateNotFoundError */
  abstract renderEmail(
    template: string,
    locale: Locale,
    variables: TemplateVariables,
  ): Promise<RenderedEmail>;
}
