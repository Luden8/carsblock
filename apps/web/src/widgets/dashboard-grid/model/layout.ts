import type { WidgetId } from "@carsblock/contracts";

/** saved — видимые виджеты по порядку; null — раскладку не меняли. */
export function visibleWidgets(available: WidgetId[], saved: readonly WidgetId[] | null) {
  return saved ? saved.filter((id) => available.includes(id)) : available;
}
