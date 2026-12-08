import "server-only";
import type { Budget, RouteOption, TariffSettings } from "@carsblock/contracts";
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

export async function compareRoutes(query: { from: string; to: string; currency: string; amountMinor?: number }) {
  const params = new URLSearchParams({ from: query.from, to: query.to, currency: query.currency });
  if (query.amountMinor) params.set("amountMinor", String(query.amountMinor));
  try {
    return (await apiFetch<{ items: RouteOption[] }>(`/api/v1/planner?${params}`)).items;
  } catch (error) {
    redirectIfSignedOut(error);
    throw error;
  }
}
