"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSession } from "next-auth/react";
import { toast } from "sonner";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import type {
  CreateColorPayload,
  CreateColorResult,
  ProductColorWithUsage,
  UpdateColorPayload,
} from "../types/color.type";

const KEY = ["product-colors"];

/**
 * Surface what the API actually said.
 *
 * A generic "could not do that" hides validation detail the backend
 * already took the trouble to produce, which turns a one-line fix into
 * a debugging session. Nest sends `message` as a string or an array of
 * per-field failures.
 */
function apiMessage(err: unknown, fallback: string): string {
  const data = (err as { response?: { data?: { message?: unknown } } })
    ?.response?.data?.message;
  if (Array.isArray(data)) return data.join(", ");
  if (typeof data === "string" && data.trim()) return data;
  return fallback;
}

/**
 * The company's colour palette.
 *
 * No storeId anywhere: the palette is company-scoped so that "Bordeaux"
 * means one thing everywhere. companyId comes off the JWT.
 */
export function useColors() {
  const axios = useAxiosAuth();
  const { data: session } = useSession();

  return useQuery<ProductColorWithUsage[]>({
    queryKey: KEY,
    enabled: !!session?.backendTokens?.accessToken,
    queryFn: async () => {
      const res = await axios.get("/api/catalog/product-colors");
      // Every backend response is wrapped as { status, data } by
      // ResponseInterceptor, so the payload is one level in.
      return res.data.data;
    },
    retry: (failureCount, err: unknown) => {
      const code = (err as { response?: { status?: number } })?.response
        ?.status;
      if (code === 401 || code === 403) return false;
      return failureCount < 2;
    },
  });
}

export function useCreateColor() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (payload: CreateColorPayload) => {
      const res = await axios.post("/api/catalog/product-colors", payload);
      return res.data.data as CreateColorResult;
    },
    onSuccess: (result) => {
      qc.invalidateQueries({ queryKey: KEY });
      // Resolving to an existing colour is the feature working, not a
      // failure — say so plainly rather than claiming a new one was made.
      const name = result?.color?.name;
      if (!name) {
        toast.success("Colour saved");
        return;
      }
      toast[result.created ? "success" : "info"](
        result.created ? `Added ${name}` : `You already have ${name}`,
      );
    },
    onError: (err: unknown) =>
      toast.error(apiMessage(err, "Could not add that colour.")),
  });
}

export function useUpdateColor() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async ({
      colorId,
      payload,
    }: {
      colorId: string;
      payload: UpdateColorPayload;
    }) => {
      const res = await axios.patch(
        `/api/catalog/product-colors/${colorId}`,
        payload,
      );
      return res.data.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: KEY });
      // Products read the palette live, so every storefront using this
      // colour has already changed.
      qc.invalidateQueries({ queryKey: ["products"] });
      toast.success("Colour updated");
    },
    onError: (err: unknown) =>
      toast.error(apiMessage(err, "Could not update that colour.")),
  });
}

export function useDeleteColor() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (colorId: string) => {
      const res = await axios.delete(`/api/catalog/product-colors/${colorId}`);
      return res.data.data as { id: string; affectedOptionValues: number };
    },
    onSuccess: (result) => {
      qc.invalidateQueries({ queryKey: KEY });
      qc.invalidateQueries({ queryKey: ["products"] });
      toast.success(
        result.affectedOptionValues
          ? `Colour deleted — ${result.affectedOptionValues} product option(s) fall back to the default swatch`
          : "Colour deleted",
      );
    },
    onError: (err: unknown) =>
      toast.error(apiMessage(err, "Could not delete that colour.")),
  });
}

export function useBulkCreateColors() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (colors: CreateColorPayload[]) => {
      const res = await axios.post("/api/catalog/product-colors/bulk", {
        colors,
      });
      return res.data.data as {
        created: { id: string; name: string; hex: string }[];
        existing: { id: string; name: string; hex: string }[];
      };
    },
    onSuccess: (result) => {
      qc.invalidateQueries({ queryKey: KEY });
      toast.success(
        `Added ${result.created.length} colour(s)` +
          (result.existing.length
            ? `, ${result.existing.length} already existed`
            : ""),
      );
    },
    onError: (err: unknown) =>
      toast.error(apiMessage(err, "Could not add those colours.")),
  });
}
