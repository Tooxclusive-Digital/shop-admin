"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Session } from "next-auth";
import type { AxiosInstance } from "axios";
import type {
  BundleDetail,
  BundleItemInput,
  CreateBundlePayload,
  UpdateBundlePayload,
} from "../types/bundle.type";

export function useGetBundleDetail(
  bundleId: string | null,
  session: Session | null,
  axios: AxiosInstance,
) {
  const hasToken = Boolean(session?.backendTokens?.accessToken);

  return useQuery({
    queryKey: ["products", "bundle", bundleId],
    enabled: !!bundleId && hasToken,
    queryFn: async () => {
      const res = await axios.get(`/api/catalog/products/${bundleId}/edit`);
      return (res.data.data ?? res.data) as BundleDetail;
    },
  });
}

export function useGetBundleAvailability(
  bundleId: string | null,
  session: Session | null,
  axios: AxiosInstance,
) {
  const hasToken = Boolean(session?.backendTokens?.accessToken);

  return useQuery({
    queryKey: ["products", "bundle", bundleId, "availability"],
    enabled: !!bundleId && hasToken,
    queryFn: async () => {
      const res = await axios.get(
        `/api/catalog/products/${bundleId}/bundle-availability`,
      );
      const payload = res.data.data ?? res.data;
      return Number(payload?.available ?? 0);
    },
  });
}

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

export function useUpdateBundleItems(axios: AxiosInstance) {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (args: {
      bundleId: string;
      items: BundleItemInput[];
    }) => {
      const res = await axios.patch(
        `/api/catalog/products/${args.bundleId}/bundle-items`,
        { items: args.items },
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
