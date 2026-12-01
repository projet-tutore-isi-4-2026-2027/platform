import { join } from 'node:path';
import { TemplateNotFoundError } from '../../application/ports/template-renderer.port.js';
import { FileTemplateRenderer } from './file-template-renderer.js';

const renderer = new FileTemplateRenderer(
  join(import.meta.dirname, '..', '..', '..', 'templates'),
);

describe('FileTemplateRenderer (real templates of the repository)', () => {
  it('should_render_the_sign_in_sms_in_french', async () => {
    const sms = await renderer.render(
      'verification-code.PHONE_SIGN_IN',
      'SMS',
      'fr',
      { code: '482913', expiresInMinutes: '5' },
    );
    expect(sms).toEqual({
      channel: 'SMS',
      locale: 'fr',
      text: 'LightWay : votre code de connexion est 482913. Il expire dans 5 minutes. Ne le communiquez à personne.',
    });
  });

  it('should_render_the_email_in_english_with_text_and_html', async () => {
    const email = await renderer.render(
      'verification-code.EMAIL_VERIFICATION',
      'EMAIL',
      'en',
      { code: '123456', expiresInMinutes: '5' },
    );
    if (email.channel !== 'EMAIL') throw new Error('expected an e-mail');
    expect(email.subject).toBe('LightWay - Confirm your e-mail address');
    expect(email.text).toContain('123456');
    expect(email.html).toContain('123456');
    expect(email.html).toContain('<html lang="en">');
    expect(email.html).not.toMatch(/\{(code|expiresInMinutes)\}/);
  });

  it('should_escape_values_in_html', async () => {
    const email = await renderer.render(
      'verification-code.EMAIL_VERIFICATION',
      'EMAIL',
      'fr',
      { code: '<b>1</b>', expiresInMinutes: '5' },
    );
    if (email.channel !== 'EMAIL') throw new Error('expected an e-mail');
    expect(email.html).toContain('&lt;b&gt;1&lt;/b&gt;');
    expect(email.text).toContain('<b>1</b>');
  });

  it('should_fail_for_an_unknown_template_or_a_path', async () => {
    await expect(
      renderer.render('nope', 'SMS', 'fr', {}),
    ).rejects.toBeInstanceOf(TemplateNotFoundError);
    await expect(
      renderer.render('../templates', 'SMS', 'fr', {}),
    ).rejects.toBeInstanceOf(TemplateNotFoundError);
  });

  it('should_fail_when_the_channel_does_not_match_the_files', async () => {
    await expect(
      renderer.render('verification-code.PHONE_SIGN_IN', 'EMAIL', 'fr', {}),
    ).rejects.toBeInstanceOf(TemplateNotFoundError);
  });
});
