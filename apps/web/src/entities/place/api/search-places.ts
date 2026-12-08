import type { Place } from "@carsblock/contracts";
import type { ComboboxOption } from "@carsblock/ui";

/** Название страны добавляет сервер: Chrome не знает киргизских названий. */
export type PlaceSuggestion = Place & { country: string };

export function toOption(place: PlaceSuggestion): ComboboxOption {
  return { id: place.id, label: place.name, description: place.country };
}

/** Вызывается из браузера, поэтому идёт через маршрут Next.js, а не в API напрямую. */
export async function searchPlaces(query: string, signal: AbortSignal): Promise<ComboboxOption[]> {
  const response = await fetch(`/api/places?q=${encodeURIComponent(query)}`, { signal });
  if (!response.ok) throw new Error(`places: ${response.status}`);
  const body = (await response.json()) as { items: PlaceSuggestion[] };
  return body.items.map(toOption);
}
