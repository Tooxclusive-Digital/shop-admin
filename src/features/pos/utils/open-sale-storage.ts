import type {
  POSCartLine,
  POSCustomItem,
  POSDiscount,
} from "../types/pos.type";

/**
 * The sale being rung up, kept in this browser so it survives the page
 * reloading: a browser drops the memory of a window left in the
 * background and reloads it on return, and the till's cart was only in
 * memory, so the sale was gone unless it had been held. Per store and
 * location, like parked sales (see use-parked-sales.ts).
 */
export type POSOpenSale = {
  savedAt: number;
  cart: POSCartLine[];
  customItems: POSCustomItem[];
  discounts: POSDiscount[];
  shippingFee: number;
  customerId: string | null;
};

/** A sale left open longer than this is yesterday's, not this customer's. */
const MAX_AGE_MS = 12 * 60 * 60 * 1000;

export const openSaleKey = (tillKey: string, locationId: string) =>
  `${tillKey}:${locationId}:open-sale`;

export function readOpenSale(key: string): POSOpenSale | null {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    const sale = JSON.parse(raw) as POSOpenSale;
    if (
      !Array.isArray(sale.cart) ||
      !Array.isArray(sale.customItems) ||
      !Array.isArray(sale.discounts) ||
      Date.now() - sale.savedAt > MAX_AGE_MS
    ) {
      window.localStorage.removeItem(key);
      return null;
    }
    return sale;
  } catch {
    // Private mode, blocked site data, or a corrupt entry: no saved sale.
    return null;
  }
}

/** Saves the sale, or forgets it when there's nothing in it. */
export function writeOpenSale(key: string, sale: Omit<POSOpenSale, "savedAt">) {
  try {
    const empty =
      sale.cart.length === 0 &&
      sale.customItems.length === 0 &&
      sale.discounts.length === 0 &&
      !sale.shippingFee &&
      !sale.customerId;
    if (empty) window.localStorage.removeItem(key);
    else {
      window.localStorage.setItem(
        key,
        JSON.stringify({ ...sale, savedAt: Date.now() }),
      );
    }
  } catch {
    // Quota or private mode: the sale just isn't kept across a reload.
  }
}
