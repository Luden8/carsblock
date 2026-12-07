"use client";

import { cn, Logo } from "@carsblock/ui";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { routes } from "@/shared/config";

const items = [
  { href: routes.orders, label: "orders", match: (path: string) => path !== routes.newOrder },
  { href: routes.newOrder, label: "newOrder", match: (path: string) => path === routes.newOrder },
] as const;

/** Телефон — нижняя панель под большим пальцем, от lg — боковое меню. */
export function AppShell({ children, languageSwitcher }: { children: ReactNode; languageSwitcher?: ReactNode }) {
  const t = useTranslations("nav");
  const path = usePathname() ?? "";

  return (
    <div className="flex min-h-dvh flex-col lg:flex-row">
      <div className="border-b border-border bg-surface lg:w-60 lg:shrink-0 lg:border-e lg:border-b-0">
        <header className="flex min-h-14 items-center justify-between gap-3 px-4 py-2 lg:py-5">
          <Link href={routes.orders} className="flex min-h-11 items-center">
            <Logo />
          </Link>
          <div className="lg:hidden">{languageSwitcher}</div>
        </header>
        <nav
          aria-label={t("sections")}
          className="fixed inset-x-0 bottom-0 z-10 border-t border-border bg-surface pb-[env(safe-area-inset-bottom)] lg:static lg:border-0 lg:px-3"
        >
          <ul className="grid grid-cols-2 gap-1 p-2 lg:grid-cols-1 lg:p-0">
            {items.map((item) => {
              const active = item.match(path);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex min-h-11 items-center justify-center rounded-control px-3 text-sm font-semibold lg:justify-start",
                      active ? "bg-info-bg text-info-fg" : "text-muted hover:bg-surface-2 hover:text-text",
                    )}
                  >
                    {t(item.label)}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
        <div className="hidden px-4 pt-6 lg:block">{languageSwitcher}</div>
      </div>
      <main className="min-w-0 flex-1 px-4 pt-5 pb-24 sm:px-6 lg:px-8 lg:pb-8">
        <div className="mx-auto flex max-w-6xl flex-col gap-5">{children}</div>
      </main>
    </div>
  );
}
