import type { Role } from "@carsblock/contracts";
import type { AvatarTone } from "@carsblock/ui";

/** Цвет роли одинаков в меню, в команде и на входе. */
export const roleTones: Record<Role, AvatarTone> = { owner: "violet", logist: "info", driver: "success" };
