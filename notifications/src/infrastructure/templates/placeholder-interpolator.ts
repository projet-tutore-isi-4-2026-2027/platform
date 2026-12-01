import type { TemplateVariables } from '../../application/ports/rendered-message.js';

/** Replaces each {name} by its value. An unknown placeholder is left as it is. */
export function interpolate(
  content: string,
  variables: TemplateVariables,
): string {
  return content.replace(
    /\{(\w+)\}/g,
    (placeholder, name: string) => variables[name] ?? placeholder,
  );
}

/** Same, with the values HTML-escaped (for the HTML part of an e-mail). */
export function interpolateHtml(
  content: string,
  variables: TemplateVariables,
): string {
  const escaped = Object.fromEntries(
    Object.entries(variables).map(([name, value]) => [name, escapeHtml(value)]),
  );
  return interpolate(content, escaped);
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
