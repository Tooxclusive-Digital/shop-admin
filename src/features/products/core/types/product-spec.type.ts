export type ProductSpec = {
  id: string;
  companyId: string;
  productId: string;
  /** Storefront block: "dimensions", "layers", or null for ungrouped. */
  group: string | null;
  /** Machine name, derived from the label by the backend. */
  key: string;
  label: string;
  value: string;
  unit: string | null;
  position: number;
};

/** What the form sends. `key` is derived server-side from the label. */
export type ProductSpecInput = {
  group?: string | null;
  label: string;
  value: string;
  unit?: string | null;
  position?: number;
};

/** A row being edited, before it has been saved. */
export type SpecDraft = {
  /** Local-only id so React keys survive reordering and deletion. */
  rowId: string;
  group: string;
  label: string;
  value: string;
  unit: string;
};
