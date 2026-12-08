"use client";

import type { Me } from "@carsblock/contracts";
import { Avatar, cn, LayoutDashboard, LayoutList, Logo, LogoMark, MapIcon, RouteIcon, Truck, Users } from "@carsblock/ui";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ViewTransition, type ReactNode } from "react";
import { roleTones } from "@/entities/member";
import { routes } from "@/shared/config";

const items = [
  { href: routes.dashboard, label: "dashboard", permission: "orders:read-all", Icon: LayoutDashboard },
  { href: routes.orders, label: "orders", permission: undefined, Icon: LayoutList },
  { href: routes.planner, label: "planner", permission: "budget:manage", Icon: RouteIcon },
  { href: routes.map, label: "map", permission: undefined, Icon: MapIcon },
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
    <div className="flex min-w-0 flex-1 items-center gap-3 lg:flex-none">
      <Avatar name={me.user.name} tone={roleTones[me.role]} />
      <div className="min-w-0">
        <p className="truncate text-sm font-semibold">{me.user.name}</p>
        <p className="truncate text-xs text-muted">
          {me.role === "driver" ? <Truck aria-hidden className="me-1 inline size-3.5 align-[-2px]" /> : null}
          {t(`roles.${me.role}`)} · {me.company.name}
        </p>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-dvh flex-col lg:flex-row">
      <div className="bg-surface shadow-sm lg:sticky lg:top-0 lg:z-20 lg:flex lg:h-dvh lg:w-18 lg:shrink-0 lg:flex-col lg:items-center lg:gap-4 lg:bg-rail lg:py-4 lg:shadow-none">
        <header className="flex min-h-14 items-center justify-between gap-3 px-4 py-2 lg:min-h-0 lg:p-0">
          <Link href={routes.orders} className="flex min-h-11 items-center lg:justify-center lg:focus-visible:outline-primary">
            <span className="lg:hidden">
              <Logo />
            </span>
            <span className="hidden lg:block">
              <LogoMark className="size-10" />
              <span className="sr-only">CarsBlock</span>
            </span>
          </Link>
          <div className="lg:hidden">{languageSwitcher}</div>
        </header>
        <div className="flex items-center gap-3 border-t border-border py-2 ps-4 pe-2 lg:hidden">
          {profile}
          {logout}
        </div>
        <nav
          aria-label={t("nav.sections")}
          // Своё имя: страница при смене проезжает под меню, а не поверх него.
          className="fixed inset-x-0 bottom-0 z-10 border-t border-border bg-surface pb-[env(safe-area-inset-bottom)] [view-transition-name:cb-nav] lg:static lg:border-0 lg:bg-transparent"
        >
          <ul className="grid auto-cols-fr grid-flow-col gap-1 p-2 lg:grid-flow-row lg:p-0">
            {visible.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={current === item.href ? "page" : undefined}
                  className={cn(
                    "group relative flex min-h-14 flex-col items-center justify-center gap-1 rounded-control px-2 text-center text-xs font-semibold",
                    "lg:size-11 lg:min-h-0 lg:px-0 lg:focus-visible:outline-primary",
                    current === item.href
                      ? "bg-info-bg text-info-fg lg:bg-rail-active lg:text-primary"
                      : "text-muted hover:bg-surface-2 hover:text-text lg:text-rail-fg lg:hover:bg-rail-active lg:hover:text-primary",
                  )}
                >
                  <item.Icon aria-hidden className="size-5 shrink-0" />
                  {/* На lg подпись всплывает рядом, но остаётся именем ссылки. */}
                  <span className="lg:pointer-events-none lg:absolute lg:start-full lg:ms-3 lg:rounded-control lg:bg-text lg:px-3 lg:py-1.5 lg:whitespace-nowrap lg:text-surface lg:opacity-0 lg:group-hover:opacity-100 lg:group-focus-visible:opacity-100">
                    {t(`nav.${item.label}`)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="hidden items-center justify-end gap-5 px-8 pt-4 lg:flex">
          {languageSwitcher}
          <div className="flex items-center gap-2">
            {profile}
            {logout}
          </div>
        </div>
        <main className="min-w-0 flex-1 px-4 pt-5 pb-24 sm:px-6 lg:px-8 lg:pt-4 lg:pb-8">
          {/*
            Другой адрес — старая страница уходит, новая поднимается.
            Тот же адрес (фильтр, сохранение, открытый редактор) — мягкая смена без движения.
          */}
          <ViewTransition key={path} enter="cb-enter" exit="cb-exit" update="cb-fade" default="none">
            <div className="mx-auto flex max-w-6xl flex-col gap-5">{children}</div>
          </ViewTransition>
        </main>
      </div>
    </div>
  );
}
