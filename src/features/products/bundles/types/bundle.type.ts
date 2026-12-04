import type { ProductImageDto } from "@/features/products/core/hooks/use-product-image-editor";

export type CreateBundlePayload = {
  storeId: string;
  productType: "bundle";
  name: string;
  description?: string | null;
  status?: "draft" | "active" | "archived";
  metadata?: Record<string, unknown>;
  categoryIds?: string[];
  images?: ProductImageDto[];
  defaultImageIndex?: number;
};

export type UpdateBundlePayload = {
  // Required by UpdateProductDto server-side (no @IsOptional there).
  storeId: string;
  name?: string;
  description?: string | null;
  status?: "draft" | "active" | "archived";
  metadata?: Record<string, unknown>;
  categoryIds?: string[];
  /** Replaces the whole set when present — saved images must be included. */
  images?: ProductImageDto[];
  /** Combined index into `images`, or into the saved set when `images` is absent. */
  defaultImageIndex?: number;
};

// ── Bundle items ────────────────────────────────────────────────────────────
// An item is a whole PRODUCT: the shopper picks its variant (one per unit
// when it's ×2 or more), from every active variant or only the ones the
// merchant offers.

export type BundleItemOption = { name: string; values: string[] };

export type BundleItemVariant = {
  id: string;
  productId: string;
  title: string | null;
  sku: string | null;
  option1: string | null;
  option2: string | null;
  option3: string | null;
  isActive: boolean;
  regularPrice: string;
  salePrice: string | null;
};

export type BundleItemOptions = {
  productId: string;
  options: BundleItemOption[];
  variants: BundleItemVariant[];
};

export type BundleComponentProduct = {
  id: string;
  componentProductId: string;
  quantity: number;
  sortOrder: number;
  productName: string;
  productSlug: string;
  imageUrl: string | null;
  /** Null offers every active variant. */
  allowedVariantIds: string[] | null;
  /** A choice item: shoppers pick one of these products. Null otherwise. */
  choiceProductIds: string[] | null;
  choices: { productId: string; name: string }[];
  label: string | null;
  /** The name of the pick between the products, e.g. "Scent". */
  choiceLabel: string | null;
  options: BundleItemOption[];
  variants: BundleItemVariant[];
};

export type BundlePriceMode = "discount" | "fixed";

export type BundleComponentsDetail = {
  components: BundleComponentProduct[];
  discountPercent: number;
  priceMode: BundlePriceMode;
  fixedPrice: number | null;
  /** Normalised option names ("size") picked once for every item. */
  sharedOptions: string[];
};

export type BundleComponentInput = {
  componentProductId: string;
  quantity: number;
  allowedVariantIds?: string[] | null;
  choiceProductIds?: string[] | null;
  label?: string | null;
  choiceLabel?: string | null;
};

export type BundlePricingInput = {
  discountPercent: number;
  priceMode: BundlePriceMode;
  fixedPrice: number | null;
  sharedOptions: string[];
};
