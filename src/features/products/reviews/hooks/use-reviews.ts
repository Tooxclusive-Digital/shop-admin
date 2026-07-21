"use client";

import { useQuery } from "@tanstack/react-query";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useUpdateMutation } from "@/shared/hooks/use-update-mutation";
import type {
  Review,
  ReviewQuery,
  UpdateReviewPayload,
} from "../types/review.type";

export type ReviewsResponse = {
  items: Review[];
  total: number;
  limit: number;
  offset: number;
};

export function useGetReviews(
  params: ReviewQuery = {},
  session?: { backendTokens?: { accessToken?: string } } | null
) {
  const axios = useAxiosAuth();
  const hasToken = Boolean(session?.backendTokens?.accessToken);

  // convert boolean -> "true"/"false" for backend DTO
  const apiParams = {
    ...params,
    search: params.search?.trim() || undefined,
    limit: params.limit ?? 50,
    offset: params.offset ?? 0,
    storeId: params.storeId || undefined,
    isApproved:
      typeof params.isApproved === "boolean"
        ? params.isApproved
          ? "true"
          : "false"
        : undefined,
  };

  return useQuery({
    queryKey: ["reviews", apiParams],
    placeholderData: (prev) => prev,
    queryFn: async () => {
      const res = await axios.get("/api/catalog/reviews", {
        params: apiParams,
      });
      const raw = res.data.data ?? res.data;

      // ✅ normalize
      if (Array.isArray(raw)) {
        return {
          items: raw as Review[],
          total: raw.length,
          limit: apiParams.limit,
          offset: apiParams.offset,
        } satisfies ReviewsResponse;
      }

      return raw as ReviewsResponse; // expects { items, total, limit, offset }
    },
    enabled: hasToken,
    staleTime: 10_000,
  });
}

export function useUpdateReview(reviewId: string) {
  const update = useUpdateMutation<UpdateReviewPayload>({
    endpoint: `/api/catalog/reviews/${reviewId}`,
    successMessage: "Review updated successfully.",
    refetchKey: ["reviews", "reviews-count"],
  });

  return { updateReview: update };
}

export function useReviewCounts(
  params: { search?: string; storeId?: string },
  session?: { backendTokens?: { accessToken?: string } } | null,
) {
  const { search, storeId } = params;
  const axios = useAxiosAuth();
  const hasToken = Boolean(session?.backendTokens?.accessToken);

  const query = useQuery({
    queryKey: ["reviews-count", { search, storeId }],
    enabled: hasToken,
    staleTime: 10_000,
    queryFn: async (): Promise<{
      all: number;
      approved: number;
      pending: number;
    }> => {
      const res = await axios.get("/api/catalog/reviews/status-counts", {
        params: { search, storeId },
      });
      return res.data.data ?? res.data;
    },
  });

  return {
    all: query.data?.all ?? 0,
    approved: query.data?.approved ?? 0,
    pending: query.data?.pending ?? 0,
    isLoading: query.isLoading,
  };
}
