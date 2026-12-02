"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Session } from "next-auth";
import type { AxiosInstance } from "axios";
import type {
  CreateBundlePayload,
  UpdateBundlePayload,
  BundleComponentsDetail,
  BundleComponentInput,
  BundleItemOptions,
  BundlePricingInput,
} from "../types/bundle.type";

export function useCreateBundle(axios: AxiosInstance) {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (payload: CreateBundlePayload) => {
      const res = await axios.post("/api/catalog/products", payload);
      return res.data.data ?? res.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["products"] });
    },
  });
}

export function useUpdateBundle(axios: AxiosInstance) {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (args: {
      bundleId: string;
      input: UpdateBundlePayload;
    }) => {
      const res = await axios.patch(
        `/api/catalog/products/${args.bundleId}`,
        args.input,
      );
      return res.data.data ?? res.data;
    },
    onSuccess: (_data, variables) => {
      qc.invalidateQueries({ queryKey: ["products"] });
      qc.invalidateQueries({
        queryKey: ["products", "bundle", variables.bundleId],
      });
    },
  });
}

// ── Premium (mix-and-match) bundle components ──────────────────────────────

export function useGetBundleComponents(
  bundleId: string | null,
  session: Session | null,
  axios: AxiosInstance,
) {
  const hasToken = Boolean(session?.backendTokens?.accessToken);

  return useQuery({
    queryKey: ["products", "bundle-components", bundleId],
    enabled: !!bundleId && hasToken,
    queryFn: async () => {
      const res = await axios.get(
        `/api/catalog/products/${bundleId}/bundle-components`,
      );
      return (res.data.data ?? res.data) as BundleComponentsDetail;
    },
  });
}

export function useUpdateBundleComponents(axios: AxiosInstance) {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (args: {
      bundleId: string;
      items: BundleComponentInput[];
      pricing: BundlePricingInput;
    }) => {
      const res = await axios.patch(
        `/api/catalog/products/${args.bundleId}/bundle-components`,
        { items: args.items, ...args.pricing },
      );
      return (res.data.data ?? res.data) as BundleComponentsDetail;
    },
    onSuccess: (_data, variables) => {
      qc.invalidateQueries({ queryKey: ["products"] });
      qc.invalidateQueries({
        queryKey: ["products", "bundle-components", variables.bundleId],
      });
    },
  });
}

/** Options and variants of the products in (or being added to) a bundle. */
export function useBundleItemOptions(
  productIds: string[],
  session: Session | null,
  axios: AxiosInstance,
) {
  const hasToken = Boolean(session?.backendTokens?.accessToken);
  const ids = [...new Set(productIds)].sort();

  return useQuery({
    queryKey: ["products", "bundle-item-options", ids.join(",")],
    enabled: ids.length > 0 && hasToken,
    queryFn: async () => {
      const res = await axios.get("/api/catalog/products/bundle-item-options", {
        params: { ids: ids.join(",") },
      });
      const list = (res.data.data ?? res.data) as BundleItemOptions[];
      return new Map(list.map((item) => [item.productId, item]));
    },
  });
}
