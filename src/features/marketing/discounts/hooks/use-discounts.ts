import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Session } from "next-auth";
import type { AxiosInstance } from "axios";
import type {
  CreateDiscountCodeInput,
  DiscountCode,
  DiscountCodeRedemption,
  UpdateDiscountCodeInput,
} from "../types/discount.type";

/* -----------------------------
 * List discount codes
 * ------------------------------*/
export function useGetDiscountCodes(
  params: { storeId?: string | null; status?: "active" | "inactive" },
  session: Session | null,
  axios: AxiosInstance
) {
  const storeKey = params.storeId ?? "company-default";
  const statusKey = params.status ?? "all";

  return useQuery({
    queryKey: ["marketing", "discounts", "list", storeKey, statusKey],
    enabled: !!session?.backendTokens?.accessToken && !!params.storeId,
    placeholderData: (prev) => prev,
    queryFn: async (): Promise<DiscountCode[]> => {
      const res = await axios.get("/api/discounts", {
        params: { storeId: params.storeId, status: params.status },
      });
      return res.data.data;
    },
  });
}

/* -----------------------------
 * Create discount code
 * ------------------------------*/
export function useCreateDiscountCode(
  session: Session | null,
  axios: AxiosInstance
) {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (input: CreateDiscountCodeInput) => {
      const res = await axios.post("/api/discounts", input);
      return res.data.data as DiscountCode;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["marketing", "discounts"] });
    },
  });
}

/* -----------------------------
 * Update discount code
 * ------------------------------*/
export function useUpdateDiscountCode(
  session: Session | null,
  axios: AxiosInstance
) {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (args: {
      id: string;
      storeId: string;
      input: UpdateDiscountCodeInput;
    }) => {
      const res = await axios.patch(`/api/discounts/${args.id}`, args.input, {
        params: { storeId: args.storeId },
      });
      return res.data.data as DiscountCode;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["marketing", "discounts"] });
    },
  });
}

/* -----------------------------
 * Delete discount code
 * ------------------------------*/
export function useDeleteDiscountCode(
  session: Session | null,
  axios: AxiosInstance
) {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (args: { id: string; storeId: string }) => {
      const res = await axios.delete(`/api/discounts/${args.id}`, {
        params: { storeId: args.storeId },
      });
      return res.data.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["marketing", "discounts"] });
    },
  });
}

/* -----------------------------
 * Redemptions (usage report)
 * ------------------------------*/
export function useGetDiscountRedemptions(
  args: { id: string; storeId: string } | null,
  session: Session | null,
  axios: AxiosInstance
) {
  return useQuery({
    queryKey: ["marketing", "discounts", "redemptions", args?.id],
    enabled: !!session?.backendTokens?.accessToken && !!args?.id,
    queryFn: async (): Promise<DiscountCodeRedemption[]> => {
      const res = await axios.get(`/api/discounts/${args!.id}/redemptions`, {
        params: { storeId: args!.storeId },
      });
      return res.data.data;
    },
  });
}
