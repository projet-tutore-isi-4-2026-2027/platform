/** Languages in which every template exists. */
export const LOCALES = ['fr', 'en'] as const;
export type Locale = (typeof LOCALES)[number];

/** Language used when the requested one is missing or unknown (architecture 21.2). */
export const DEFAULT_LOCALE: Locale = 'fr';

/** "en", "EN-us" -> en; anything else (or nothing) -> fr. */
export function toLocale(value: string | null | undefined): Locale {
  const language = value?.trim().toLowerCase().slice(0, 2) ?? '';
  return (LOCALES as readonly string[]).includes(language)
    ? (language as Locale)
    : DEFAULT_LOCALE;
}
