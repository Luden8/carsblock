import "server-only";
import type { Member } from "@carsblock/contracts";
import { apiFetch } from "./client";
import { redirectIfSignedOut } from "./session";

export async function listMembers() {
  try {
    return (await apiFetch<{ items: Member[] }>("/api/v1/members")).items;
  } catch (error) {
    redirectIfSignedOut(error);
    throw error;
  }
}
