"use server";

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
