import type { Locale } from "@/shared/i18n";
import type ru from "@/shared/i18n/messages/ru.json";

// Опечатка в ключе перевода становится ошибкой типов.
declare module "next-intl" {
  interface AppConfig {
    Locale: Locale;
    Messages: typeof ru;
  }
}
