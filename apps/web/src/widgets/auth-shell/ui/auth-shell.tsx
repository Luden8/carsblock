import { ClipboardList, Languages, Logo, ShieldCheck } from "@carsblock/ui";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

const points = [
  { key: "orders", Icon: ClipboardList },
  { key: "roles", Icon: ShieldCheck },
  { key: "languages", Icon: Languages },
] as const;

/** Телефон — только форма. От lg слева рассказ о продукте. */
export function AuthShell({ children, languageSwitcher }: { children: ReactNode; languageSwitcher?: ReactNode }) {
  const t = useTranslations("brand");
  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <aside data-theme="dark" className="hidden bg-bg p-10 text-text lg:flex lg:flex-col lg:gap-10 xl:p-14">
        <Logo />
        <div className="my-auto flex max-w-md flex-col gap-10">
          <div className="flex flex-col gap-3">
            <p className="text-4xl font-semibold tracking-tight text-balance">{t("headline")}</p>
            <p className="text-muted">{t("summary")}</p>
          </div>
          <ul className="flex flex-col gap-6">
            {points.map(({ key, Icon }) => (
              <li key={key} className="flex gap-4">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-control bg-primary text-on-primary">
                  <Icon aria-hidden className="size-5" />
                </span>
                <div className="min-w-0">
                  <p className="font-semibold">{t(`${key}.title`)}</p>
                  <p className="text-sm text-muted">{t(`${key}.text`)}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </aside>
      <div className="flex min-w-0 flex-col px-4 py-4 sm:px-8">
        <header className="flex items-center justify-between gap-3 lg:justify-end">
          <div className="lg:hidden">
            <Logo />
          </div>
          {languageSwitcher}
        </header>
        <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-8">{children}</main>
      </div>
    </div>
  );
}
