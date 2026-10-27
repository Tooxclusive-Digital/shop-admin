"use client";

import { usePersistedState } from "@/shared/hooks/use-persisted-state";
import type { POSParkedSale } from "../types/pos.type";

/** Parked sales are a working surface, not history — keep it shallow. */
export const MAX_PARKED_SALES = 20;

// A stable empty list: usePersistedState hands back its default as-is
// when nothing is stored, and a fresh [] every render would be a new
// snapshot each time.
const NONE: POSParkedSale[] = [];

/**
 * Sales the cashier has put aside to serve the next person: a customer
 * gone to fetch one more item, or to find their card.
 *
 * Kept in this browser, like the rest of the till (see tillKey in
 * sales-transaction-client.tsx), and per location: a cart is rung up
 * against one location's stock, which is why switching location clears
 * it. The POS app parks sales the same way, on the device, so a sale
 * parked on one till can't be picked up on another; that would need the
 * cart on the server.
 */
export function useParkedSales(tillKey: string, locationId: string) {
  const [parked, setParked] = usePersistedState<POSParkedSale[]>(
    `${tillKey}:${locationId || "none"}:parked`,
    NONE,
  );

  /**
   * Parks a sale, optionally taking another off the list in the same
   * write, which is how a swap stays one step. Refuses rather than
   * dropping the oldest when the list is full: a parked sale is a
   * customer coming back to pay.
   */
  const park = (
    sale: Omit<POSParkedSale, "id" | "parkedAt">,
    resumingId?: string,
  ) => {
    const rest = parked.filter((s) => s.id !== resumingId);
    if (rest.length >= MAX_PARKED_SALES) return false;
    setParked([
      { ...sale, id: crypto.randomUUID(), parkedAt: Date.now() },
      ...rest,
    ]);
    return true;
  };

  const remove = (id: string) =>
    setParked(parked.filter((s) => s.id !== id));

  return { parked, park, remove };
}
