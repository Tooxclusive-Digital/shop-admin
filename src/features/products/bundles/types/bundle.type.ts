export type BundleComponent = {
  componentVariantId: string;
  quantity: number;
  sortOrder: number;
  productName: string;
  variantTitle: string | null;
  sku: string | null;
  regularPrice: string;
};

export type BundleDetail = {
  id: string;
  name: string;
  description: string | null;
  status: "draft" | "active" | "archived";
  sku: string | null;
  regularPrice: string | null;
  salePrice: string | null;
  bundleItems: BundleComponent[];
};

export type BundleItemInput = {
  componentVariantId: string;
  quantity: number;
};

export type CreateBundlePayload = {
  storeId: string;
  productType: "bundle";
  name: string;
  description?: string | null;
  status?: "draft" | "active" | "archived";
  sku?: string;
  regularPrice: string;
  salePrice?: string;
  bundleItems: BundleItemInput[];
};

export type UpdateBundlePayload = {
  name?: string;
  description?: string | null;
  status?: "draft" | "active" | "archived";
  sku?: string;
  regularPrice?: string;
  salePrice?: string;
};
