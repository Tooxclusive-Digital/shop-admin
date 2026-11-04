import type { StoreLocationRow } from "../types/inventory.type";

/**
 * A store's active locations in the order the admin lists them: the
 * warehouse first, then the primary store, then by name. The first one is
 * the default wherever a location has to be picked.
 */
export function sortActiveLocations(
  locations: StoreLocationRow[],
): StoreLocationRow[] {
  return locations
    .filter((l) => l.isActive)
    .sort((a, b) => {
      const aWarehouse = a.type === "warehouse" ? 0 : 1;
      const bWarehouse = b.type === "warehouse" ? 0 : 1;
      if (aWarehouse !== bWarehouse) return aWarehouse - bWarehouse;

      const aPrimary = a.isPrimary ? 0 : 1;
      const bPrimary = b.isPrimary ? 0 : 1;
      if (aPrimary !== bPrimary) return aPrimary - bPrimary;

      return (a.name ?? "").localeCompare(b.name ?? "");
    });
}
