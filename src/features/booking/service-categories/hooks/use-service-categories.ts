"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSession } from "next-auth/react";
import type { Session } from "next-auth";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useCreateMutation } from "@/shared/hooks/use-create-mutation";
import { useUpdateMutation } from "@/shared/hooks/use-update-mutation";
import { useDeleteMutation } from "@/shared/hooks/use-delete-mutation";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import type {
  ServiceCategory,
  CreateServiceCategoryPayload,
  UpdateServiceCategoryPayload,
} from "../types/service-category.type";

export function useServiceCategories(
  session: Session | null,
  storeId: string | null
) {
  const axios = useAxiosAuth();
  const storeKey = storeId ?? "no-store";

  const canFetch = !!session?.backendTokens?.accessToken && !!storeId;

  const q = useQuery<ServiceCategory[]>({
    queryKey: ["booking-service-categories", storeKey],
    enabled: canFetch,
    queryFn: async () => {
      const res = await axios.get("/api/booking/service-categories", {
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
    categories: q.data ?? [],
    isLoading: q.isLoading,
    isFetching: q.isFetching,
    isError: q.isError,
  };
}

export function useCreateServiceCategory() {
  const qc = useQueryClient();
  return useCreateMutation<CreateServiceCategoryPayload>({
    endpoint: "/api/booking/service-categories",
    successMessage: "Category created",
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["booking-service-categories"] }),
  });
}

export function useUpdateServiceCategory(categoryId: string) {
  const qc = useQueryClient();
  return useUpdateMutation<UpdateServiceCategoryPayload>({
    endpoint: `/api/booking/service-categories/${categoryId}`,
    successMessage: "Category updated",
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["booking-service-categories"] }),
  });
}

export function useDeleteServiceCategory(categoryId: string) {
  const qc = useQueryClient();
  return useDeleteMutation({
    endpoint: `/api/booking/service-categories/${categoryId}`,
    successMessage: "Category deleted",
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["booking-service-categories"] }),
  });
}

export function useReorderServiceCategories() {
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const qc = useQueryClient();
  const { activeStoreId } = useStoreScope();

  const storeKey = activeStoreId ?? "no-store";
  const canMutate = !!session?.backendTokens?.accessToken && !!activeStoreId;

  const mutation = useMutation({
    mutationFn: async (items: { categoryId: string; sortOrder: number }[]) => {
      if (!canMutate) throw new Error("Not authenticated or store not selected");
      const res = await axios.patch(
        "/api/booking/service-categories/reorder",
        { items },
        { params: { storeId: activeStoreId } },
      );
      return res.data;
    },
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["booking-service-categories", storeKey] }),
  });

  return { ...mutation, canReorder: canMutate && !mutation.isPending };
}
