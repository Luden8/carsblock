"use server";

import type { Role } from "@carsblock/contracts";
import { revalidatePath } from "next/cache";
import { ApiError, apiFetch, redirectIfSignedOut } from "@/shared/api";
import { toApiErrorCode } from "@/shared/config";
import type { RoleFormState } from "../ui/role-form";

export async function setRoleAction(role: Role, _: RoleFormState, data: FormData): Promise<RoleFormState> {
  try {
    await apiFetch(`/api/v1/roles/${encodeURIComponent(role)}`, {
      method: "POST",
      body: JSON.stringify({ permissions: data.getAll("permissions") }),
    });
  } catch (error) {
    redirectIfSignedOut(error);
    return { errorCode: toApiErrorCode(error instanceof ApiError ? error.body.code : undefined) };
  }
  revalidatePath("/", "layout");
  return { saved: true };
}
