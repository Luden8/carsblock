"use client";

import type { OrderStatus, Point } from "@carsblock/contracts";
import { cn } from "@carsblock/ui";
import "leaflet/dist/leaflet.css";
import "./route-map.css";
import type { Map as LeafletMap, Polyline } from "leaflet";
import { useEffect, useRef, useState } from "react";

export type MapRoute = {
  id: string;
  href: string;
  title: string;
  vehicle: string;
  direction: string;
  statusLabel: string;
  status: OrderStatus;
  from: Point;
  to: Point;
};

type Props = {
  routes: MapRoute[];
  tileUrl: string;
  /** Название карты для скринридера. */
  label: string;
  focused?: string;
  className?: string;
};

const latLng = ({ lat, lon }: Point): [number, number] => [lat, lon];

/** Тексты пишутся пользователями: только textContent, никогда не HTML. */
function popup(route: MapRoute) {
  const box = document.createElement("div");
  const link = document.createElement("a");
  link.href = route.href;
  link.textContent = `${route.title} · ${route.statusLabel}`;
  box.append(link);
  for (const text of [route.vehicle, route.direction]) {
    const line = document.createElement("div");
    line.textContent = text;
    box.append(line);
  }
  return box;
}

/** Линии прямые: это направление перевозки, а не дорога. */
export function RouteMap({ routes, tileUrl, label, focused, className }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<LeafletMap | null>(null);
  const lines = useRef(new Map<string, Polyline>());
  const [ready, setReady] = useState(false);
  // Список приходит новым объектом при каждом рендере сервера: перерисовываем только при изменениях.
  const signature = JSON.stringify(routes);

  useEffect(() => {
    let cancelled = false;
    const drawn = lines.current;
    void import("leaflet").then(({ default: L }) => {
      if (cancelled || !box.current) return;
      const created = L.map(box.current, { scrollWheelZoom: false });
      L.tileLayer(tileUrl, { attribution: "© OpenStreetMap", maxZoom: 18 }).addTo(created);
      const all: [number, number][] = [];
      for (const route of JSON.parse(signature) as MapRoute[]) {
        const ends = [latLng(route.from), latLng(route.to)];
        all.push(...ends);
        const style = { className: `route-line route-${route.status}`, weight: 3, opacity: 0.85 };
        const line = L.polyline(ends, { ...style, dashArray: route.status === "new" ? "6 8" : undefined });
        line.bindPopup(popup(route)).addTo(created);
        L.circleMarker(ends[0]!, { ...style, radius: 5, fillOpacity: 0 }).addTo(created);
        L.circleMarker(ends[1]!, { ...style, radius: 5, fillOpacity: 1, className: `${style.className} route-end` })
          .bindPopup(popup(route))
          .addTo(created);
        drawn.set(route.id, line);
      }
      // Без маршрутов показываем главный рынок: Центральную Азию.
      if (all.length > 0) created.fitBounds(all, { padding: [32, 32] });
      else created.setView([42, 70], 4);
      map.current = created;
      setReady(true);
    });
    return () => {
      cancelled = true;
      setReady(false);
      drawn.clear();
      map.current?.remove();
      map.current = null;
    };
  }, [signature, tileUrl]);

  useEffect(() => {
    const line = focused ? lines.current.get(focused) : undefined;
    if (!ready || !line || !map.current) return;
    map.current.fitBounds(line.getBounds(), { padding: [48, 48] });
    line.openPopup();
  }, [focused, ready]);

  // isolate: слои Leaflet с большим z-index не должны перекрывать нижнее меню.
  return (
    <div
      ref={box}
      role="region"
      aria-label={label}
      className={cn("relative isolate z-0 h-72 w-full overflow-hidden rounded-card border border-border", className)}
    />
  );
}
