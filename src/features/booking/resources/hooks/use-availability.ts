"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { Session } from "next-auth";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useCreateMutation } from "@/shared/hooks/use-create-mutation";
import { toast } from "sonner";
import { extractErrorMessage } from "@/shared/utils/error-handler";
import { useSession } from "next-auth/react";
import type {
  WeeklyHoursSlot,
  SetWeeklyHoursPayload,
  DateOverride,
  CreateDateOverridePayload,
} from "../types/resource.type";

export function useWeeklyHours(session: Session | null, resourceId: string | null) {
  const axios = useAxiosAuth();
  const canFetch = !!session?.backendTokens?.accessToken && !!resourceId;

  const q = useQuery<WeeklyHoursSlot[]>({
    queryKey: ["booking-weekly-hours", resourceId],
    enabled: canFetch,
    queryFn: async () => {
      const res = await axios.get(
        `/api/booking/resources/${resourceId}/weekly-hours`,
      );
      return res.data?.data ?? res.data;
    },
  });

  return { slots: q.data ?? [], isLoading: q.isLoading };
}

// Weekly hours is a full-replace endpoint (POST), not a create mutation
// semantically, but useCreateMutation's POST + toast/refetch plumbing
// fits without modification.
export function useSetWeeklyHours(resourceId: string) {
  const qc = useQueryClient();
  return useCreateMutation<SetWeeklyHoursPayload>({
    endpoint: `/api/booking/resources/${resourceId}/weekly-hours`,
    successMessage: "Working hours saved",
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["booking-weekly-hours", resourceId] });
      // Saving hours completes the availability_set onboarding step on the
      // backend, so the cached checklist is stale until it refetches.
      qc.invalidateQueries({ queryKey: ["onboarding"] });
    },
  });
}

export function useDateOverrides(session: Session | null, resourceId: string | null) {
  const axios = useAxiosAuth();
  const canFetch = !!session?.backendTokens?.accessToken && !!resourceId;

  const q = useQuery<DateOverride[]>({
    queryKey: ["booking-date-overrides", resourceId],
    enabled: canFetch,
    queryFn: async () => {
      const res = await axios.get(
        `/api/booking/resources/${resourceId}/date-overrides`,
      );
      return res.data?.data ?? res.data;
    },
  });

  return { overrides: q.data ?? [], isLoading: q.isLoading };
}

export function useCreateDateOverride(resourceId: string) {
  const qc = useQueryClient();
  return useCreateMutation<CreateDateOverridePayload>({
    endpoint: `/api/booking/resources/${resourceId}/date-overrides`,
    successMessage: "Date override added",
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["booking-date-overrides", resourceId] }),
  });
}

export function useDeleteDateOverride(resourceId: string) {
  const qc = useQueryClient();
  const { data: session } = useSession();
  const axios = useAxiosAuth();

  // No per-override useDeleteMutation instance since the id isn't known
  // until render time (one row per override) — a thin manual caller
  // instead, matching useDeleteMutation's behavior (toast + invalidate).
  return async (overrideId: string) => {
    try {
      await axios.delete(
        `/api/booking/resources/${resourceId}/date-overrides/${overrideId}`,
        {
          headers: {
            Authorization: `Bearer ${session?.backendTokens?.accessToken}`,
          },
        },
      );
      toast.success("Date override removed");
      await qc.invalidateQueries({
        queryKey: ["booking-date-overrides", resourceId],
      });
    } catch (error) {
      toast.error(extractErrorMessage(error) ?? "An error occurred");
    }
  };
}
