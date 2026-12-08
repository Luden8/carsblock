import { cn } from "@carsblock/ui";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { routes } from "@/shared/config";

export function TeamTabs({ current }: { current: "members" | "roles" | "tariffs" }) {
  const t = useTranslations("team");
  const tabs = [
    { id: "members", href: routes.team, label: t("tabMembers") },
    { id: "roles", href: routes.roles, label: t("tabRoles") },
    { id: "tariffs", href: routes.tariffs, label: t("tabTariffs") },
  ] as const;
  return (
    <nav aria-label={t("title")} className="flex w-fit gap-1 rounded-control bg-surface-2 p-1">
      {tabs.map((tab) => (
        <Link
          key={tab.id}
          href={tab.href}
          aria-current={tab.id === current ? "page" : undefined}
          className={cn(
            "flex min-h-11 items-center rounded-control px-4 text-sm font-semibold",
            tab.id === current ? "bg-surface text-text shadow-sm" : "text-muted hover:text-text",
          )}
        >
          {tab.label}
        </Link>
      ))}
    </nav>
  );
}
