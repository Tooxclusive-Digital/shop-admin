import { AxiosInstance } from "axios";

export type OptionValueImage = {
  id: string;
  src: string;
  alt: string | null;
};

/** Keyed by option value id — "the five Navy shots", "the five Clay shots". */
export type OptionValueImageMap = Record<string, OptionValueImage[]>;

export async function fetchOptionValueImages(
  axios: AxiosInstance,
  productId: string,
): Promise<OptionValueImageMap> {
  const res = await axios.get(
    `/api/catalog/products/${productId}/option-value-images`,
  );
  return res.data.data as OptionValueImageMap;
}

/**
 * Replaces one value's whole list. Order is the array order — the
 * merchant drags to reorder and the position falls out of it.
 *
 * An empty array is a legitimate call: it untags the value, which falls
 * the storefront gallery back to the product's own images.
 */
export async function replaceOptionValueImages(
  axios: AxiosInstance,
  productId: string,
  optionValueId: string,
  imageIds: string[],
) {
  const res = await axios.put(
    `/api/catalog/products/${productId}/option-value-images/${optionValueId}`,
    { imageIds },
  );
  return res.data.data;
}
