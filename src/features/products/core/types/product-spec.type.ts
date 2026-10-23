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

/** The product's dimensions diagram, as saved. */
export type DimensionsImage = { url: string };

/**
 * A diagram already uploaded to storage but not yet attached to a
 * product: on Add Product there is no product to attach it to until the
 * form has been submitted.
 */
export type PendingDimensionsImage = {
  key: string;
  mimeType: string;
  /** The uploaded file's public address, for the preview. */
  url: string;
};
