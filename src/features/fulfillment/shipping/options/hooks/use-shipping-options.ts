import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { Session } from "next-auth";
import type { AxiosInstance } from "axios";

export type ShippingPricingMode = "flat" | "weight";

/** A stored weight band — bounds in grams, inclusive; a null max is the
 *  "anything heavier" band. */
export type ShippingWeightTier = {
  id: string;
  minWeightGrams: number;
  maxWeightGrams: number | null;
  amount: string | number;
  sortOrder: number;
};

export type ShippingOption = {
  id: string;
  name: string;
  countryCode?: string | null;
  states: string[];
  // The API returns numeric columns as strings.
  price: number | string;
  pricingMode: ShippingPricingMode;
  freeShippingThreshold: string | number | null;
  weightTiers: ShippingWeightTier[];
  isActive: boolean;
  sortOrder: number;
};

/** What the form sends. Weight bands go as "up to N kg" — the API works
 *  out each band's lower bound from the one before it. Leaving
 *  `weightTiers` out keeps the stored bands; sending it replaces them. */
export type ShippingOptionInput = {
  name: string;
  /** Derived from the regions picked; there's no country field. */
  countryCode?: string | null;
  states: string[];
  price: number;
  pricingMode: ShippingPricingMode;
  weightTiers?: Array<{ maxWeightKg: number | null; amount: number }>;
  freeShippingThreshold: number | null;
  isActive?: boolean;
};

const QK = (storeId?: string | null) => ["shipping", "options", storeId];

export function useGetShippingOptions(
  session: Session | null,
  axios: AxiosInstance,
  storeId: string | null,
) {
  return useQuery({
    queryKey: QK(storeId),
    enabled: !!session?.backendTokens?.accessToken && !!storeId,
    queryFn: async (): Promise<ShippingOption[]> => {
      const res = await axios.get("/api/shipping/options", {
        params: { storeId },
      });
      return res.data.data;
    },
  });
}

export function useCreateShippingOption(
  session: Session | null,
  axios: AxiosInstance,
) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (
      body: { storeId: string } & ShippingOptionInput,
    ): Promise<ShippingOption> => {
      const res = await axios.post("/api/shipping/options", body);
      return res.data.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["shipping", "options"] });
      // Creating the first shipping option is what flips the onboarding
      // checklist's shipping step — invalidate so it reflects immediately
      // instead of only after a page reload.
      qc.invalidateQueries({ queryKey: ["onboarding"] });
    },
  });
}

export function useUpdateShippingOption(
  session: Session | null,
  axios: AxiosInstance,
) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      ...body
    }: { id: string } & Partial<ShippingOptionInput>): Promise<ShippingOption> => {
      const res = await axios.put(`/api/shipping/options/${id}`, body);
      return res.data.data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["shipping", "options"] }),
  });
}

export function useDeleteShippingOption(
  session: Session | null,
  axios: AxiosInstance,
) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string): Promise<void> => {
      await axios.delete(`/api/shipping/options/${id}`);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["shipping", "options"] }),
  });
}

export function useToggleShippingOption(
  session: Session | null,
  axios: AxiosInstance,
) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string): Promise<ShippingOption> => {
      const res = await axios.patch(`/api/shipping/options/${id}/toggle`);
      return res.data.data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["shipping", "options"] }),
  });
}
