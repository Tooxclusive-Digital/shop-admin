import { AxiosInstance } from "axios";
import { POSCheckoutPayload, POSOrder, POSVariant } from "../types/pos.type";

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
    params,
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
