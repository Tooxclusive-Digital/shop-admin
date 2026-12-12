import { useCreateMutation } from "@/shared/hooks/use-create-mutation";
import { useUpdateMutation } from "@/shared/hooks/use-update-mutation";
import { useQuery } from "@tanstack/react-query";
import type { AxiosInstance } from "axios";
import type { Session } from "next-auth";
import type { TransferDetail } from "../types/transfer.type";

export type CreateTransferPayload = {
  fromLocationId: string;
  toLocationId: string;
  reference?: string;
  notes?: string;
  items: { productVariantId: string; quantity: number }[];
};

export type UpdateTransferItemsPayload = {
  items: { productVariantId: string; quantity: number }[];
};

export function useCreateTransfer() {
  const createTransfer = useCreateMutation<CreateTransferPayload>({
    endpoint: "/api/inventory/transfers",
    successMessage: "Transfer created successfully",
    refetchKey: "inventory", // ✅ pick a key that matches your queries
  });

  return { createTransfer };
}

export function useUpdateTransferItems(transferId: string) {
  const updateTransferItems = useUpdateMutation<UpdateTransferItemsPayload>({
    endpoint: `/api/inventory/transfers/${transferId}/items`,
    method: "PATCH",
    successMessage: "Transfer items updated successfully",
    refetchKey: "inventory",
  });

  return { updateTransferItems };
}

export function useGetTransfer(
  transferId: string | null,
  session: Session | null,
  axios: AxiosInstance,
) {
  return useQuery({
    queryKey: ["inventory", "transfers", transferId],
    enabled: !!transferId && !!session?.backendTokens?.accessToken,
    queryFn: async (): Promise<TransferDetail> => {
      const res = await axios.get(`/api/inventory/transfers/${transferId}`);
      return res.data.data;
    },
  });
}

/**
 * Every active location in the company, with its store: the far end of a
 * transfer (where it goes, or where a request asks from) can be any of
 * them, whatever stores the person works in.
 */
export function useTransferPlaces(
  session: Session | null,
  axios: AxiosInstance,
) {
  return useQuery({
    queryKey: ["inventory", "transfer-places"],
    enabled: !!session?.backendTokens?.accessToken,
    staleTime: 5 * 60 * 1000,
    queryFn: async (): Promise<
      {
        id: string;
        name: string;
        type: string | null;
        storeId: string;
        storeName: string | null;
      }[]
    > => {
      const res = await axios.get("/api/inventory/transfers/places");
      return res.data.data;
    },
  });
}

export type SuggestedTransferLine = {
  productVariantId: string;
  quantity: number;
  productName: string | null;
  variantTitle: string | null;
  sku: string | null;
};

/**
 * What Rebalance Suggestions proposes moving from one location to
 * another over the report's window, for a new transfer to start from.
 */
export function useTransferSuggestions(
  session: Session | null,
  axios: AxiosInstance,
  route: {
    fromLocationId?: string;
    toLocationId?: string;
    since?: string;
    until?: string;
    storeId?: string;
  } | null,
) {
  return useQuery({
    queryKey: ["inventory", "transfer-suggestions", route],
    enabled:
      !!session?.backendTokens?.accessToken &&
      !!route?.fromLocationId &&
      !!route?.toLocationId,
    queryFn: async (): Promise<SuggestedTransferLine[]> => {
      const res = await axios.get(
        "/api/inventory/planning/transfer-suggestions",
        { params: route },
      );
      return res.data.data;
    },
  });
}
