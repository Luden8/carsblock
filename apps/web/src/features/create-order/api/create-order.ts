"use server";

import type { Order } from "@carsblock/contracts";
import { getLocale } from "next-intl/server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ApiError, apiFetch, redirectIfSignedOut } from "@/shared/api";
import { routes, toApiErrorCode } from "@/shared/config";
import { parseOrderForm } from "../model/parse-order-form";
import type { CreateOrderState } from "../model/state";

export async function createOrderAction(_: CreateOrderState, data: FormData): Promise<CreateOrderState> {
  const values = Object.fromEntries(
    [...data.entries()].filter((entry): entry is [string, string] => typeof entry[1] === "string"),
  );
  const parsed = parseOrderForm(data, await getLocale());
  if (!parsed.ok) return { values, fields: parsed.fields };

  let order: Order;
  try {
    order = await apiFetch<Order>("/api/v1/orders", { method: "POST", body: JSON.stringify(parsed.order) });
  } catch (error) {
    redirectIfSignedOut(error);
    if (error instanceof ApiError) {
      return { values, errorCode: toApiErrorCode(error.body.code), fields: error.body.fields };
    }
    return { values, errorCode: "unavailable" };
  }
  revalidatePath(routes.orders);
  redirect(routes.order(order.id));
}
