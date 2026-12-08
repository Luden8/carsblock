import "server-only";
import type { Budget, TariffSettings } from "@carsblock/contracts";
import { apiFetch } from "./client";
import { redirectIfSignedOut } from "./session";

export async function getBudget(orderId: string) {
  try {
    return await apiFetch<Budget>(`/api/v1/orders/${encodeURIComponent(orderId)}/budget`);
  } catch (error) {
    redirectIfSignedOut(error);
    throw error;
  }
}

export async function getTariffs() {
  try {
    return await apiFetch<TariffSettings>("/api/v1/tariffs");
  } catch (error) {
    redirectIfSignedOut(error);
    throw error;
  }
}
