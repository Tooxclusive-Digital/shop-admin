"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Session } from "next-auth";
import { toast } from "sonner";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import type {
  BookingLocation,
  UpsertBookingLocationPayload,
} from "../types/booking-location.type";

/**
 * The store's booking location.
 *
 * Returns null rather than an empty list when none is set: the merchant
 * has one address, not a collection, and the form should show empty
 * fields rather than "no results".
 */
export function useBookingLocation(
  session: Session | null,
  storeId: string | null,
) {
  const axios = useAxiosAuth();

  return useQuery<BookingLocation | null>({
    queryKey: ["booking-location", storeId ?? "no-store"],
    enabled: !!session?.backendTokens?.accessToken && !!storeId,
    queryFn: async () => {
      const res = await axios.get("/api/booking/locations", {
        params: { storeId },
      });
      return res.data?.data ?? null;
    },
  });
}

export function useUpsertBookingLocation(storeId: string | null) {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (payload: UpsertBookingLocationPayload) => {
      const res = await axios.patch("/api/booking/locations", payload, {
        params: { storeId },
      });
      return (res.data?.data ?? res.data) as BookingLocation;
    },
    onSuccess: () => {
      qc.invalidateQueries({
        queryKey: ["booking-location", storeId ?? "no-store"],
      });
      toast.success("Location saved");
    },
    onError: (err) => {
      const e = err as { response?: { data?: { message?: string } } };
      toast.error(e.response?.data?.message ?? "Could not save the location");
    },
  });
}
