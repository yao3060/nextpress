export const LOCALES = ["zh-CN", "en"] as const;

export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = "zh-CN";

export const LOCALE_KEY = "nextpress_locale";

export function isLocale(value: string): value is Locale {
  return value === "zh-CN" || value === "en";
}

export function parseLocale(value: string | null | undefined): Locale {
  return value && isLocale(value) ? value : DEFAULT_LOCALE;
}
