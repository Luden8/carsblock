"use client";

import type { Me } from "@carsblock/contracts";
import { Avatar, cn, LayoutList, Logo, Plus, Truck, Users } from "@carsblock/ui";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { roleTones } from "@/entities/member";
import { routes } from "@/shared/config";

const items = [
  { href: routes.orders, label: "orders", permission: undefined, Icon: LayoutList },
  { href: routes.newOrder, label: "newOrder", permission: "orders:create", Icon: Plus },
  { href: routes.team, label: "team", permission: "members:manage", Icon: Users },
] as const;

type Props = { me: Me; children: ReactNode; languageSwitcher?: ReactNode; logout?: ReactNode };

/** Телефон — нижняя панель под большим пальцем, от lg — боковое меню. */
export function AppShell({ me, children, languageSwitcher, logout }: Props) {
  const t = useTranslations();
  const path = usePathname() ?? "";
  const visible = items.filter((item) => !item.permission || me.permissions.includes(item.permission));
  // Карточка заявки относится к разделу «Заявки».
  const current = visible.find((item) => item.href !== routes.orders && path.startsWith(item.href))?.href ?? routes.orders;

  const profile = (
    <div className="flex min-w-0 flex-1 items-center gap-3">
      <Avatar name={me.user.name} tone={roleTones[me.role]} />
      <div className="min-w-0">
        <p className="truncate text-sm font-semibold">{me.user.name}</p>
        <p className="truncate text-xs text-muted">
          {me.role === "driver" ? <Truck aria-hidden className="me-1 inline size-3.5 align-[-2px]" /> : null}
          {t(`roles.${me.role}`)}
          {/* В узком боковом меню компания идёт отдельной строкой, иначе обрезается. */}
          <span className="lg:hidden"> · </span>
          <span className="lg:block lg:truncate">{me.company.name}</span>
        </p>
      </div>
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
        <div className="flex items-center gap-3 border-t border-border py-2 ps-4 pe-2 lg:hidden">
          {profile}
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
                      "flex min-h-14 flex-col items-center justify-center gap-1 rounded-control px-2 text-center text-xs font-semibold",
                      "lg:min-h-11 lg:flex-row lg:justify-start lg:gap-3 lg:px-3 lg:text-sm",
                      current === item.href ? "bg-info-bg text-info-fg" : "text-muted hover:bg-surface-2 hover:text-text",
                    )}
                  >
                    <item.Icon aria-hidden className="size-5 shrink-0" />
                    {t(`nav.${item.label}`)}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ) : null}
        <div className="mt-auto hidden flex-col gap-4 px-3 py-4 lg:flex">
          <div className="px-1">{languageSwitcher}</div>
          <div className="flex items-center gap-2 border-t border-border ps-1 pt-4">
            {profile}
            {logout}
          </div>
        </div>
      </div>
      <main className="min-w-0 flex-1 px-4 pt-5 pb-24 sm:px-6 lg:px-8 lg:pb-8">
        <div className="mx-auto flex max-w-6xl flex-col gap-5">{children}</div>
      </main>
    </div>
  );
}
