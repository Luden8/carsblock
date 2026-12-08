import "server-only";
import type { Named, Order } from "@carsblock/contracts";
import { ApiError, apiFetch } from "./client";
import { redirectIfSignedOut } from "./session";

export async function listOrders() {
  try {
    return (await apiFetch<{ items: Order[] }>("/api/v1/orders")).items;
  } catch (error) {
    redirectIfSignedOut(error);
    throw error;
  }
}

export async function getOrder(id: string): Promise<Order | null> {
  try {
    return await apiFetch<Order>(`/api/v1/orders/${encodeURIComponent(id)}`);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    redirectIfSignedOut(error);
    throw error;
  }
}

export async function listDrivers() {
  try {
    return (await apiFetch<{ items: Named[] }>("/api/v1/drivers")).items;
  } catch (error) {
    redirectIfSignedOut(error);
    throw error;
  }
}
