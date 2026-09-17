"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { Session } from "next-auth";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useCreateMutation } from "@/shared/hooks/use-create-mutation";
import { useUpdateMutation } from "@/shared/hooks/use-update-mutation";
import { useDeleteMutation } from "@/shared/hooks/use-delete-mutation";
import type {
  Service,
  CreateServicePayload,
  UpdateServicePayload,
} from "../types/service.type";

export function useServices(
  session: Session | null,
  storeId: string | null,
  opts?: { categoryId?: string }
) {
  const axios = useAxiosAuth();
  const qc = useQueryClient();
  const storeKey = storeId ?? "no-store";

  const canFetch = !!session?.backendTokens?.accessToken && !!storeId;

  const q = useQuery<Service[]>({
    queryKey: ["booking-services", storeKey, opts?.categoryId ?? "all"],
    enabled: canFetch,
    queryFn: async () => {
      const res = await axios.get("/api/booking/services", {
        params: { storeId, categoryId: opts?.categoryId },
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

  const invalidate = async () => {
    await qc.invalidateQueries({ queryKey: ["booking-services", storeKey] });
  };

  return {
    services: q.data ?? [],
    isLoading: q.isLoading,
    isFetching: q.isFetching,
    isError: q.isError,
    invalidate,
  };
}

export function useService(session: Session | null, serviceId: string | null) {
  const axios = useAxiosAuth();
  const canFetch = !!session?.backendTokens?.accessToken && !!serviceId;

  const q = useQuery<Service>({
    queryKey: ["booking-service", serviceId],
    enabled: canFetch,
    queryFn: async () => {
      const res = await axios.get(`/api/booking/services/${serviceId}`);
      return res.data?.data ?? res.data;
    },
  });

  return { service: q.data ?? null, isLoading: q.isLoading };
}

// Separate hooks (not returned from useServices as factory functions) so
// rules-of-hooks holds, and so components that only need one mutation
// (e.g. a create/edit modal) don't pay for the list query too.
export function useCreateService() {
  const qc = useQueryClient();
  return useCreateMutation<CreateServicePayload>({
    endpoint: "/api/booking/services",
    successMessage: "Service created",
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["booking-services"] });
      // Creating a service completes the services_added onboarding step on
      // the backend, so the cached checklist is stale until it refetches.
      qc.invalidateQueries({ queryKey: ["onboarding"] });
    },
  });
}

export function useUpdateService(serviceId: string) {
  const qc = useQueryClient();
  return useUpdateMutation<UpdateServicePayload>({
    endpoint: `/api/booking/services/${serviceId}`,
    successMessage: "Service updated",
    onSuccess: () => qc.invalidateQueries({ queryKey: ["booking-services"] }),
  });
}

export function useDeleteService(serviceId: string) {
  const qc = useQueryClient();
  return useDeleteMutation({
    endpoint: `/api/booking/services/${serviceId}`,
    successMessage: "Service deleted",
    onSuccess: () => qc.invalidateQueries({ queryKey: ["booking-services"] }),
  });
}
