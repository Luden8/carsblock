import "server-only";
import type { Order } from "@carsblock/contracts";
import { ApiError, apiFetch } from "./client";

export async function listOrders() {
  return (await apiFetch<{ items: Order[] }>("/api/v1/orders")).items;
}

export async function getOrder(id: string): Promise<Order | null> {
  try {
    return await apiFetch<Order>(`/api/v1/orders/${encodeURIComponent(id)}`);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}
