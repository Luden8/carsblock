"use client";

import { cn } from "@carsblock/ui";
import { useLocale, useTranslations } from "next-intl";
import { locales, type Locale } from "@/shared/i18n";

// В Киргизии язык привычно обозначают кодом страны.
const short: Record<Locale, string> = { ru: "RU", ky: "KG", en: "EN" };

export function LanguageSwitcher({ action }: { action: (data: FormData) => void | Promise<void> }) {
  const t = useTranslations("languages");
  const current = useLocale();

  return (
    <form action={action}>
      <div role="group" aria-label={t("label")} className="flex w-fit gap-1 rounded-control bg-surface-2 p-1">
        {locales.map((locale) => (
          <button
            key={locale}
            type="submit"
            name="locale"
            value={locale}
            lang={locale}
            aria-label={`${short[locale]}, ${t(locale)}`}
            aria-pressed={locale === current}
            className={cn(
              "min-h-9 min-w-11 rounded-control px-2 text-xs font-bold",
              locale === current ? "bg-surface text-text shadow-sm" : "text-muted hover:text-text",
            )}
          >
            {short[locale]}
          </button>
        ))}
      </div>
    </form>
  );
}
