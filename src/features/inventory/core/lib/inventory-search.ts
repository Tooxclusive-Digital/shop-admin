import type { InventoryOverviewRow } from "../types/inventory.type";

type SearchableRow = {
  productName: string | null;
  sku?: string | null;
  barcode?: string | null;
  /** A product's variants, on the row that groups them. */
  children?: InventoryOverviewRow[];
};

/** Shorter than this is a size or a count ("8", "500"), not a code. */
const MIN_CODE_LENGTH = 4;

/**
 * Whether a stock row matches what was typed or scanned: part of the
 * product's name, or the start of a SKU or barcode (as the backend's
 * barcode-search.ts does). A product's own row matches when any of its
 * variants does.
 */
export function matchesInventorySearch(row: SearchableRow, search: string) {
  const term = search.trim().toLowerCase();
  if (row.productName?.toLowerCase().includes(term)) return true;
  if (term.length < MIN_CODE_LENGTH) return false;

  return (row.children ?? [row]).some((v) =>
    [v.sku, v.barcode].some((code) => code?.toLowerCase().startsWith(term)),
  );
}
