"use client";

import type { Me } from "@carsblock/contracts";
import { cn, Logo } from "@carsblock/ui";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { routes } from "@/shared/config";

const items = [
  { href: routes.orders, label: "orders", permission: undefined },
  { href: routes.newOrder, label: "newOrder", permission: "orders:create" },
  { href: routes.team, label: "team", permission: "members:manage" },
] as const;

type Props = { me: Me; children: ReactNode; languageSwitcher?: ReactNode; logout?: ReactNode };

/** Телефон — нижняя панель под большим пальцем, от lg — боковое меню. */
export function AppShell({ me, children, languageSwitcher, logout }: Props) {
  const t = useTranslations();
  const path = usePathname() ?? "";
  const visible = items.filter((item) => !item.permission || me.permissions.includes(item.permission));
  // Карточка заявки относится к разделу «Заявки».
  const current = visible.find((item) => item.href !== routes.orders && path.startsWith(item.href))?.href ?? routes.orders;

  const who = (
    <div className="min-w-0">
      <p className="truncate text-sm font-semibold">{me.user.name}</p>
      <p className="truncate text-xs text-muted">
        {t(`roles.${me.role}`)} · {me.company.name}
      </p>
    </div>
  );

  return (
    <div className="flex min-h-dvh flex-col lg:flex-row">
      <div className="border-b border-border bg-surface lg:sticky lg:top-0 lg:flex lg:h-dvh lg:w-60 lg:shrink-0 lg:overflow-y-auto lg:flex-col lg:border-e lg:border-b-0">
        <header className="flex min-h-14 items-center justify-between gap-3 px-4 py-2 lg:py-5">
          <Link href={routes.orders} className="flex min-h-11 items-center">
            <Logo />
          </Link>
          <div className="lg:hidden">{languageSwitcher}</div>
        </header>
        <div className="flex items-center justify-between gap-3 border-t border-border px-4 py-1 lg:hidden">
          {who}
          {logout}
        </div>
        {/* С одним разделом меню только отнимает место у водителя. */}
        {visible.length > 1 ? (
          <nav
            aria-label={t("nav.sections")}
            className="fixed inset-x-0 bottom-0 z-10 border-t border-border bg-surface pb-[env(safe-area-inset-bottom)] lg:static lg:border-0 lg:px-3"
          >
            <ul className="grid auto-cols-fr grid-flow-col gap-1 p-2 lg:grid-flow-row lg:p-0">
              {visible.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={current === item.href ? "page" : undefined}
                    className={cn(
                      "flex min-h-11 items-center justify-center rounded-control px-2 text-center text-sm font-semibold lg:justify-start lg:px-3",
                      current === item.href ? "bg-info-bg text-info-fg" : "text-muted hover:bg-surface-2 hover:text-text",
                    )}
                  >
                    {t(`nav.${item.label}`)}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ) : null}
        <div className="mt-auto hidden flex-col items-start gap-3 px-4 py-5 lg:flex">
          {who}
          {logout}
          {languageSwitcher}
        </div>
      </div>
      <main className="min-w-0 flex-1 px-4 pt-5 pb-24 sm:px-6 lg:px-8 lg:pb-8">
        <div className="mx-auto flex max-w-6xl flex-col gap-5">{children}</div>
      </main>
    </div>
  );
}
