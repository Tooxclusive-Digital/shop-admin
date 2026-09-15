import type { AxiosInstance } from "axios";
import type { ProductSpec, ProductSpecInput } from "../types/product-spec.type";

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
