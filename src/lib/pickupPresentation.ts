import type { PickupKind } from "@/store/useGameStore";

/** Visual identity only; quantities and selection live in pveSupplies. */
export const PICKUP_PRESENTATION: Record<PickupKind, { color: string; label: string; unit: string }> = {
  ammo: { color: "#63ff92", label: "Ammo", unit: "rounds" },
  missile: { color: "#ffcb32", label: "Missile", unit: "missile" },
  repair: { color: "#f2f7ff", label: "Repair", unit: "health" },
};
