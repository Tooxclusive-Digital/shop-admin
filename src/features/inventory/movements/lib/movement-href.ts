import type { InventoryLedgerRow } from "../types/ledger.type";

const PAGES: Record<string, string> = {
  order: "/sales/orders",
  transfer: "/inventory/transfers",
  stock_count: "/inventory/counts",
};

/** What moved the stock: its order, transfer or count. A manual change has
 * no page of its own. */
export function movementHref(r: InventoryLedgerRow): string | null {
  const page = r.refType ? PAGES[r.refType] : undefined;
  return page && r.refId ? `${page}/${r.refId}` : null;
}
