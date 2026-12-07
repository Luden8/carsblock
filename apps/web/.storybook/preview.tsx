import type { Preview } from "@storybook/nextjs-vite";
import { NextIntlClientProvider } from "next-intl";
import { useEffect } from "react";
import en from "../src/shared/i18n/messages/en.json";
import ky from "../src/shared/i18n/messages/ky.json";
import ru from "../src/shared/i18n/messages/ru.json";
import "../src/app/styles/globals.css";

const messages = { ru, ky, en };

const preview: Preview = {
  parameters: {
    layout: "padded",
    nextjs: { appDirectory: true },
    // Нарушения доступности роняют прогон, а не только показываются в панели.
    a11y: { test: "error" },
  },
  globalTypes: {
    locale: {
      description: "Язык",
      toolbar: { title: "Язык", items: ["ru", "ky", "en"], dynamicTitle: true },
    },
    theme: {
      description: "Тема",
      toolbar: { title: "Тема", items: ["light", "dark"], dynamicTitle: true },
    },
    dir: {
      description: "Направление письма",
      toolbar: { title: "Направление", items: ["ltr", "rtl"], dynamicTitle: true },
    },
  },
  initialGlobals: {
    locale: "ru",
    theme: "light",
    dir: "ltr",
    // Mobile first: истории открываются в телефонной ширине.
    viewport: { value: "mobile2", isRotated: false },
  },
  decorators: [
    (Story, { globals }) => {
      useEffect(() => {
        document.documentElement.dataset.theme = globals.theme;
        document.documentElement.dir = globals.dir;
      }, [globals.theme, globals.dir]);
      const locale = globals.locale as keyof typeof messages;
      return (
        <NextIntlClientProvider locale={locale} messages={messages[locale]} timeZone="UTC">
          <Story />
        </NextIntlClientProvider>
      );
    },
  ],
};

export default preview;
