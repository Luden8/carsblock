export const locales = ["ru", "ky", "en"] as const;
export type Locale = (typeof locales)[number];

export const defaultLocale: Locale = "ru";
export const localeCookie = "locale";

/**
 * Для дат и чисел. В Chrome нет киргизских данных Intl, а русское оформление совпадает,
 * поэтому сервер и браузер выводят одно и то же.
 */
export const formatLocales: Record<Locale, string> = { ru: "ru-RU", ky: "ru-RU", en: "en-GB" };

export function isLocale(value: unknown): value is Locale {
  return locales.includes(value as Locale);
}

export function resolveLocale(chosen: string | undefined, acceptLanguage: string | null): Locale {
  if (isLocale(chosen)) return chosen;
  const preferred = (acceptLanguage ?? "")
    .split(",")
    .map((item) => {
      const [tag = "", ...params] = item.trim().split(";");
      const quality = params.find((param) => param.trim().startsWith("q="));
      return { language: tag.split("-")[0]!.toLowerCase(), q: quality ? Number(quality.split("=")[1]) : 1 };
    })
    .sort((a, b) => b.q - a.q)
    .find((item) => isLocale(item.language));
  return (preferred?.language as Locale | undefined) ?? defaultLocale;
}
