"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { Session } from "next-auth";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useCreateMutation } from "@/shared/hooks/use-create-mutation";
import { useUpdateMutation } from "@/shared/hooks/use-update-mutation";
import { useDeleteMutation } from "@/shared/hooks/use-delete-mutation";
import type {
  BookingResource,
  BookingResourceWithServices,
  CreateResourcePayload,
  UpdateResourcePayload,
} from "../types/resource.type";

export function useResources(session: Session | null, storeId: string | null) {
  const axios = useAxiosAuth();
  const storeKey = storeId ?? "no-store";

  const canFetch = !!session?.backendTokens?.accessToken && !!storeId;

  const q = useQuery<BookingResource[]>({
    queryKey: ["booking-resources", storeKey],
    enabled: canFetch,
    queryFn: async () => {
      const res = await axios.get("/api/booking/resources", {
        params: { storeId },
      });
      return res.data?.data ?? res.data;
    },
    retry: (failureCount, err) => {
      const code = (err as { response?: { status?: number } })?.response
        ?.status;
      if (code === 401 || code === 403) return false;
      return failureCount < 2;
    },
  });

  return {
    resources: q.data ?? [],
    isLoading: q.isLoading,
    isFetching: q.isFetching,
    isError: q.isError,
  };
}

export function useResource(
  session: Session | null,
  resourceId: string | null
) {
  const axios = useAxiosAuth();
  const canFetch = !!session?.backendTokens?.accessToken && !!resourceId;

  const q = useQuery<BookingResourceWithServices>({
    queryKey: ["booking-resource", resourceId],
    enabled: canFetch,
    queryFn: async () => {
      const res = await axios.get(`/api/booking/resources/${resourceId}`);
      return res.data?.data ?? res.data;
    },
  });

  return { resource: q.data ?? null, isLoading: q.isLoading };
}

export function useCreateResource() {
  const qc = useQueryClient();
  return useCreateMutation<CreateResourcePayload>({
    endpoint: "/api/booking/resources",
    successMessage: "Staff member added",
    onSuccess: () => qc.invalidateQueries({ queryKey: ["booking-resources"] }),
  });
}

export function useUpdateResource(resourceId: string) {
  const qc = useQueryClient();
  return useUpdateMutation<UpdateResourcePayload>({
    endpoint: `/api/booking/resources/${resourceId}`,
    successMessage: "Staff member updated",
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["booking-resources"] });
      qc.invalidateQueries({ queryKey: ["booking-resource", resourceId] });
    },
  });
}

export function useDeleteResource(resourceId: string) {
  const qc = useQueryClient();
  return useDeleteMutation({
    endpoint: `/api/booking/resources/${resourceId}`,
    successMessage: "Staff member removed",
    onSuccess: () => qc.invalidateQueries({ queryKey: ["booking-resources"] }),
  });
}
