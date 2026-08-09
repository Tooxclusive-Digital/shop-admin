"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { Session } from "next-auth";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useCreateMutation } from "@/shared/hooks/use-create-mutation";
import { useUpdateMutation } from "@/shared/hooks/use-update-mutation";
import { useDeleteMutation } from "@/shared/hooks/use-delete-mutation";
import type {
  ServiceAddon,
  CreateServiceAddonPayload,
  UpdateServiceAddonPayload,
} from "../types/service-addon.type";

export function useServiceAddons(session: Session | null, storeId: string | null) {
  const axios = useAxiosAuth();
  const storeKey = storeId ?? "no-store";

  const canFetch = !!session?.backendTokens?.accessToken && !!storeId;

  const q = useQuery<ServiceAddon[]>({
    queryKey: ["booking-service-addons", storeKey],
    enabled: canFetch,
    queryFn: async () => {
      const res = await axios.get("/api/booking/service-addons", {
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
    addons: q.data ?? [],
    isLoading: q.isLoading,
    isFetching: q.isFetching,
    isError: q.isError,
  };
}

export function useCreateServiceAddon() {
  const qc = useQueryClient();
  return useCreateMutation<CreateServiceAddonPayload>({
    endpoint: "/api/booking/service-addons",
    successMessage: "Add-on created",
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["booking-service-addons"] }),
  });
}

export function useUpdateServiceAddon(addonId: string) {
  const qc = useQueryClient();
  return useUpdateMutation<UpdateServiceAddonPayload>({
    endpoint: `/api/booking/service-addons/${addonId}`,
    successMessage: "Add-on updated",
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["booking-service-addons"] }),
  });
}

export function useDeleteServiceAddon(addonId: string) {
  const qc = useQueryClient();
  return useDeleteMutation({
    endpoint: `/api/booking/service-addons/${addonId}`,
    successMessage: "Add-on deleted",
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["booking-service-addons"] }),
  });
}
