import { AxiosInstance } from "axios";
import { POSCheckoutPayload, POSOrder, POSVariant } from "../types/pos.type";
import type { BundleDetail } from "../utils/bundle-picks";

export async function searchPOSVariantsApi(
  axios: AxiosInstance,
  params: {
    storeId: string;
    locationId: string;
    search?: string;
    limit?: number;
    offset?: number;
  },
): Promise<POSVariant[]> {
  const res = await axios.get("/api/catalog/products/variants/pos-store", {
    // Bundles come on the first page; the till asks for picks when tapped.
    params: { ...params, includeBundles: true },
  });
  return (res.data?.data ?? res.data ?? []) as POSVariant[];
}

export async function posCheckoutApi(
  axios: AxiosInstance,
  data: POSCheckoutPayload,
): Promise<POSOrder> {
  const res = await axios.post("/api/orders/pos-checkout", data);
  return (res.data?.data ?? res.data) as POSOrder;
}

/** A bundle's items and options, with stock at the till's shop. */
export async function getPosBundleApi(
  axios: AxiosInstance,
  params: { bundleProductId: string; locationId: string },
): Promise<BundleDetail> {
  const res = await axios.get("/api/orders/pos-bundle", { params });
  return (res.data?.data ?? res.data) as BundleDetail;
}
