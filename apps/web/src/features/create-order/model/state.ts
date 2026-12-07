import type { ApiErrorCode } from "@/shared/config";
import type { FieldErrors } from "./parse-order-form";

export type CreateOrderState = {
  errorCode?: ApiErrorCode;
  fields?: FieldErrors;
  values?: Record<string, string>;
};
