import type { Metadata, Viewport } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getLocale } from "next-intl/server";
import type { ReactNode } from "react";
import "@/app/styles/globals.css";
import { LanguageSwitcher, setLocaleAction } from "@/features/switch-language";
import { AppShell } from "@/widgets/app-shell";

export const metadata: Metadata = { title: { default: "CarsBlock", template: "%s · CarsBlock" } };
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" };

export default async function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang={await getLocale()}>
      <body>
        <NextIntlClientProvider>
          <AppShell languageSwitcher={<LanguageSwitcher action={setLocaleAction} />}>{children}</AppShell>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
