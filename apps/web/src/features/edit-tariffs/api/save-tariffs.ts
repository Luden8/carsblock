"use server";

import { revalidatePath } from "next/cache";
import { getLocale } from "next-intl/server";
import { budgetCurrencies, parseLines } from "@/entities/budget";
import { ApiError, apiFetch, redirectIfSignedOut } from "@/shared/api";
import { routes, toApiErrorCode } from "@/shared/config";
import type { Locale } from "@/shared/i18n";
import type { SaveState } from "../model/state";

async function post(path: string, body: unknown): Promise<SaveState> {
  try {
    await apiFetch(path, { method: "POST", body: JSON.stringify(body) });
  } catch (error) {
    redirectIfSignedOut(error);
    return { errorCode: toApiErrorCode(error instanceof ApiError ? error.body.code : undefined) };
  }
  revalidatePath(routes.tariffs);
  return { saved: true };
}

export async function saveTariffAction(data: FormData): Promise<SaveState> {
  const invalid: string[] = [];
  const lines = parseLines(data, (await getLocale()) as Locale, invalid);
  const from = String(data.get("from") ?? "");
  const to = String(data.get("to") ?? "");
  if (!from) invalid.push("from");
  if (!to) invalid.push("to");
  // Пустой тариф означает удаление, а для этого есть отдельная кнопка.
  if (lines.length === 0) invalid.push("lines");
  if (invalid.length > 0) return { errorCode: "validation", invalid };
  const name = String(data.get("name") ?? "").trim();
  return post("/api/v1/tariffs", { from, to, name, lines });
}

export async function deleteTariffAction(from: string, to: string, name: string): Promise<SaveState> {
  return post("/api/v1/tariffs", { from, to, name, lines: [] });
}

export async function saveRatesAction(data: FormData): Promise<SaveState> {
  const currencies = budgetCurrencies.filter((currency) => currency !== "KGS");
  const rates = Object.fromEntries(
    currencies.map((currency) => [currency, Number(String(data.get(currency) ?? "").trim().replace(",", "."))]),
  );
  const invalid = Object.entries(rates)
    .filter(([, rate]) => !(rate > 0))
    .map(([name]) => name);
  if (invalid.length > 0) return { errorCode: "validation", invalid };
  return post("/api/v1/rates", { rates: { ...rates, KGS: 1 } });
}
