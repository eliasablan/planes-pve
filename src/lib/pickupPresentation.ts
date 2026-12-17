import type { PickupKind } from "@/store/useGameStore";

/** Visual identity only; quantities and selection live in pveSupplies. */
export const PICKUP_PRESENTATION: Record<PickupKind, { color: string; label: string; unit: string }> = {
  ammo: { color: "#d5d9de", label: "Ammo", unit: "rounds" },
  missile: { color: "#a7becd", label: "Missile", unit: "missile" },
  repair: { color: "#96d1bf", label: "Repair", unit: "health" },
};
