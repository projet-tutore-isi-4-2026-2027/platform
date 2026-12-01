/** No file for this template, in any locale: programming error, the message goes to the .dlq. */
export class TemplateNotFoundError extends Error {
  constructor(readonly template: string) {
    super(`No template "${template}"`);
    this.name = 'TemplateNotFoundError';
  }
}
