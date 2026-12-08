"use server";

import type { Budget, BudgetPlan } from "@carsblock/contracts";
import { revalidatePath } from "next/cache";
import { getLocale } from "next-intl/server";
import { ApiError, apiFetch, redirectIfSignedOut } from "@/shared/api";
import { routes, toApiErrorCode } from "@/shared/config";
import type { Locale } from "@/shared/i18n";
import { parseBudgetForm } from "../model/parse-budget-form";
import type { SaveBudgetState } from "../model/state";

export async function saveBudgetAction(orderId: string, data: FormData): Promise<SaveBudgetState> {
  const parsed = parseBudgetForm(data, (await getLocale()) as Locale);
  if (!parsed.ok) return { errorCode: "validation", invalid: parsed.invalid };
  try {
    await apiFetch(`/api/v1/orders/${encodeURIComponent(orderId)}/budget`, {
      method: "POST",
      body: JSON.stringify(parsed.plan),
    });
  } catch (error) {
    redirectIfSignedOut(error);
    return { errorCode: toApiErrorCode(error instanceof ApiError ? error.body.code : undefined) };
  }
  revalidatePath(routes.order(orderId));
  return { saved: true };
}

/** Заменяет статьи бюджета статьями варианта, машина и пошлина остаются. */
export async function applyRouteAction(orderId: string, name: string): Promise<SaveBudgetState> {
  const path = `/api/v1/orders/${encodeURIComponent(orderId)}/budget`;
  try {
    const { options, vehicle, dutyOverride, dutyByUs } = await apiFetch<Budget>(path);
    const option = options.find((item) => item.name === name);
    if (!option) return { errorCode: "not_found" };
    const plan: BudgetPlan = { vehicle, lines: option.lines, dutyByUs, ...(dutyOverride ? { dutyOverride } : {}) };
    await apiFetch(path, { method: "POST", body: JSON.stringify(plan) });
  } catch (error) {
    redirectIfSignedOut(error);
    return { errorCode: toApiErrorCode(error instanceof ApiError ? error.body.code : undefined) };
  }
  revalidatePath(routes.order(orderId));
  return { saved: true };
}
