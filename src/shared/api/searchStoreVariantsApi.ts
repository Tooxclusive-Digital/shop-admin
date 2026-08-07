import { AxiosInstance } from "axios";

export type VariantSearchRow = {
  id: string;
  title: string;
  sku?: string | null;
  productName?: string | null;
  suggestedUnitPrice?: number | null;
  imageUrl?: string | null;
  available?: number;
  label?: string;
};

export async function searchStoreVariantsApi(
  axios: AxiosInstance,
  params: {
    storeId: string;
    /** Scopes `available` to this location instead of summing across
     * every location in the store — pass the transfer/dispatch's
     * origin location so stock shown matches what's actually there. */
    locationId?: string;
    search?: string;
    limit?: number;
    requireStock?: boolean;
  },
): Promise<VariantSearchRow[]> {
  const res = await axios.get("/api/catalog/products/variants/store", {
    params,
  });

  return (res.data.data ?? res.data) as VariantSearchRow[];
}
