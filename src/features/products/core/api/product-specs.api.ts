import type { AxiosInstance } from "axios";
import type {
  DimensionsImage,
  ProductSpec,
  ProductSpecInput,
} from "../types/product-spec.type";

export async function fetchProductSpecs(
  axios: AxiosInstance,
  productId: string
): Promise<ProductSpec[]> {
  const res = await axios.get(`/api/catalog/products/${productId}/specs`);
  // Responses are wrapped as { status, data } by the backend interceptor.
  return res.data.data as ProductSpec[];
}

/**
 * Replaces the whole set. The form edits a table and saves it, so a PUT
 * of the full list matches what the merchant actually did — an empty
 * array clears every spec.
 */
export async function replaceProductSpecs(
  axios: AxiosInstance,
  productId: string,
  specs: ProductSpecInput[]
): Promise<ProductSpec[]> {
  const res = await axios.put(`/api/catalog/products/${productId}/specs`, {
    specs,
  });
  return res.data.data as ProductSpec[];
}

/** The product's dimensions diagram, or null when it has none. */
export async function fetchDimensionsImage(
  axios: AxiosInstance,
  productId: string
): Promise<DimensionsImage | null> {
  const res = await axios.get(
    `/api/catalog/products/${productId}/specs/dimensions-image`
  );
  return (res.data.data ?? null) as DimensionsImage | null;
}

/**
 * Attaches a just-uploaded file as the dimensions diagram, replacing any
 * the product had. Sends the upload's storage key, not its address: the
 * backend checks the key is this company's own upload before using it.
 */
export async function setDimensionsImage(
  axios: AxiosInstance,
  productId: string,
  upload: { key: string; mimeType: string }
): Promise<DimensionsImage> {
  const res = await axios.put(
    `/api/catalog/products/${productId}/specs/dimensions-image`,
    upload
  );
  return res.data.data as DimensionsImage;
}

export async function removeDimensionsImage(
  axios: AxiosInstance,
  productId: string
): Promise<void> {
  await axios.delete(
    `/api/catalog/products/${productId}/specs/dimensions-image`
  );
}
