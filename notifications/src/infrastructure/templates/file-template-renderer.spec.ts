import { join } from 'node:path';
import { TemplateNotFoundError } from '../../application/errors/template-not-found.error.js';
import { FileTemplateRenderer } from './file-template-renderer.js';
import { TemplateFileLoader } from './template-file-loader.js';

const renderer = new FileTemplateRenderer(
  new TemplateFileLoader(
    join(import.meta.dirname, '..', '..', '..', 'templates'),
  ),
);

describe('FileTemplateRenderer (real templates of the repository)', () => {
  it('should_render_the_sign_in_sms_in_french', async () => {
    const sms = await renderer.renderSms(
      'verification-code.PHONE_SIGN_IN',
      'fr',
      { code: '482913', expiresInMinutes: '5' },
    );
    expect(sms).toEqual({
      locale: 'fr',
      text: 'LightWay : votre code de connexion est 482913. Il expire dans 5 minutes. Ne le communiquez à personne.',
    });
  });

  it('should_render_the_email_in_english_with_text_and_html', async () => {
    const email = await renderer.renderEmail(
      'verification-code.EMAIL_VERIFICATION',
      'en',
      {
        code: '123456',
        expiresInMinutes: '5',
      },
    );
    expect(email.subject).toBe('LightWay - Confirm your e-mail address');
    expect(email.text).toContain('123456');
    expect(email.html).toContain('<html lang="en">');
    expect(email.html).not.toMatch(/\{(code|expiresInMinutes)\}/);
  });

  it('should_fail_for_an_unknown_template_a_path_or_the_wrong_channel', async () => {
    await expect(renderer.renderSms('nope', 'fr', {})).rejects.toBeInstanceOf(
      TemplateNotFoundError,
    );
    await expect(
      renderer.renderSms('../templates', 'fr', {}),
    ).rejects.toBeInstanceOf(TemplateNotFoundError);
    await expect(
      renderer.renderEmail('verification-code.PHONE_SIGN_IN', 'fr', {}),
    ).rejects.toBeInstanceOf(TemplateNotFoundError);
  });
});
