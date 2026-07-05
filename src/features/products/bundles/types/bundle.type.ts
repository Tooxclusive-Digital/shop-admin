export type CreateBundlePayload = {
  storeId: string;
  productType: "bundle";
  name: string;
  description?: string | null;
  status?: "draft" | "active" | "archived";
  metadata?: Record<string, unknown>;
  categoryIds?: string[];
};

export type UpdateBundlePayload = {
  // Required by UpdateProductDto server-side (no @IsOptional there).
  storeId: string;
  name?: string;
  description?: string | null;
  status?: "draft" | "active" | "archived";
  metadata?: Record<string, unknown>;
  categoryIds?: string[];
};

// ── Premium (mix-and-match) bundle components ──────────────────────────────
// A component here is a whole PRODUCT — the customer picks its own variant
// on the storefront — not one fixed variant like the legacy BundleComponent
// above.

export type BundleComponentProduct = {
  id: string;
  componentProductId: string;
  quantity: number;
  sortOrder: number;
  productName: string;
  productSlug: string;
  imageUrl: string | null;
};

export type BundleComponentsDetail = {
  components: BundleComponentProduct[];
  discountPercent: number;
};

export type BundleComponentInput = {
  componentProductId: string;
  quantity: number;
};
