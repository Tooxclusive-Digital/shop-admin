import { AxiosInstance } from "axios";

export type ProductVariant = {
  id: string;
  companyId: string;
  productId: string;

  title: string | null;
  sku: string | null;
  barcode: string | null;

  option1: string | null;
  option2: string | null;
  option3: string | null;

  isActive: boolean;

  // Numbers, not strings: the mapper coerces the numeric columns with
  // Number() before sending. The type said string, so anything doing
  // arithmetic on them was working by coincidence.
  regularPrice: number;
  salePrice: number | null;
  /** What the variant costs the merchant. Null when unset — margin
   *  reporting excludes those rather than assuming zero. */
  costPrice: number | null;
  currency: string;

  weight: string | null;
  length: string | null;
  width: string | null;
  height: string | null;
  /** What length, width and height are in: cm, m, in or ft. */
  dimensionUnit?: string;

  /** Nested, matching mapVariantToResponseWithImage — these are summed
   *  across the variant's locations rather than stored on the variant,
   *  so they arrive as their own object rather than top-level fields. */
  inventory: {
    stockQuantity: number | null;
    lowStockThreshold: number | null;
  } | null;

  base64Image: string | null;

  /** The variant's assigned photo, chosen from the product's gallery.
   *  Returned by the list endpoint; null when none has been picked. */
  image: { id: string; url: string; altText: string | null } | null;
};

export async function fetchVariants(
  axios: AxiosInstance,
  productId: string,
): Promise<ProductVariant[]> {
  const res = await axios.get(`/api/catalog/products/${productId}/variants`);
  return res.data.data as ProductVariant[];
}

export async function updateVariantApi(
  axios: AxiosInstance,
  variantId: string,
  payload: Partial<ProductVariant> & { existingImageId?: string },
) {
  const res = await axios.patch(`/api/catalog/variants/${variantId}`, payload);
  return res.data.data as ProductVariant;
}

export async function bulkAssignImageApi(
  axios: AxiosInstance,
  productId: string,
  payload: { imageId: string; optionValue: string },
) {
  const res = await axios.post(
    `/api/catalog/products/${productId}/variants/bulk-assign-image`,
    payload,
  );
  return res.data.data as { updatedCount: number };
}
