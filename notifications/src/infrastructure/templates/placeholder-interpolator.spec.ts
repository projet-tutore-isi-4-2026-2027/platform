import { interpolate, interpolateHtml } from './placeholder-interpolator.js';

describe('placeholder interpolation', () => {
  it('should_replace_known_placeholders_and_keep_unknown_ones', () => {
    expect(interpolate('code {code}, {unknown}', { code: '42' })).toBe(
      'code 42, {unknown}',
    );
  });

  it('should_escape_values_in_html', () => {
    expect(interpolateHtml('<b>{code}</b>', { code: '<i>1</i>' })).toBe(
      '<b>&lt;i&gt;1&lt;/i&gt;</b>',
    );
  });
});
