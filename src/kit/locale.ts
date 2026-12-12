// The page's language (#31): English unless the address asks for another with ?locale=es. Fixed for the page's lifetime.
export const LOCALES = ["en", "es"] as const;
export type Locale = (typeof LOCALES)[number];

export const pickLocale = (search: string): Locale => {
  const asked = new URLSearchParams(search).get("locale");
  return (LOCALES as readonly string[]).includes(asked ?? "") ? (asked as Locale) : "en";
};

export const LOCALE: Locale = pickLocale(globalThis.location?.search ?? "");
if (typeof document !== "undefined") document.documentElement.lang = LOCALE;

/** The table for this page's language. */
export const pick = <S>(tables: Record<Locale, S>): S => tables[LOCALE];
