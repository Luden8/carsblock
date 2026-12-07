import "server-only";
import type { Place } from "@carsblock/contracts";
import type { Locale } from "@/shared/i18n";
import { apiFetch } from "./client";

export async function findPlaces(query: string, lang: Locale) {
  return (await apiFetch<{ items: Place[] }>(`/api/v1/places?q=${encodeURIComponent(query)}&lang=${lang}`)).items;
}
