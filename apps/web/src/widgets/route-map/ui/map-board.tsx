"use client";

import { Badge, EmptyState } from "@carsblock/ui";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { useState } from "react";
import { statusTones } from "@/entities/order";
import { RouteMap, type MapRoute } from "./route-map";

type Props = { routes: MapRoute[]; tileUrl: string; withoutPoints: number };

export function MapBoard({ routes, tileUrl, withoutPoints }: Props) {
  const t = useTranslations("map");
  const [focused, setFocused] = useState<string>();

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start">
      <div className="flex min-w-0 flex-col gap-2">
        <RouteMap routes={routes} tileUrl={tileUrl} focused={focused} label={t("title")} className="h-96 lg:h-[34rem]" />
        <p className="text-sm text-muted">
          {t("note")}
          {withoutPoints > 0 ? ` ${t("withoutPoints", { count: withoutPoints })}` : ""}
        </p>
      </div>
      {routes.length === 0 ? (
        <EmptyState title={t("emptyTitle")} description={t("emptyDescription")} />
      ) : (
        <ul aria-label={t("routes")} className="flex flex-col gap-2 lg:max-h-[34rem] lg:overflow-y-auto">
          {routes.map((route) => (
            <li key={route.id} className="rounded-card bg-surface p-3 shadow-sm">
              <div className="flex items-center justify-between gap-2">
                <Link href={route.href} className="flex min-h-11 items-center font-semibold text-accent hover:underline">
                  {route.title}
                </Link>
                <Badge tone={statusTones[route.status]}>{route.statusLabel}</Badge>
              </div>
              <button
                type="button"
                aria-pressed={focused === route.id}
                onClick={() => setFocused(route.id)}
                className="block min-h-11 w-full rounded-control px-2 py-1 text-start text-sm hover:bg-surface-2 aria-pressed:bg-info-bg aria-pressed:text-info-fg"
              >
                <span className="block font-medium break-words">{route.vehicle}</span>
                <span className="block break-words">{route.direction}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
