import type { ApiErrorCode } from "@/shared/config";

export type SaveBudgetState = { saved?: boolean; errorCode?: ApiErrorCode; invalid?: string[] };
