"use client";

import { useSession } from "next-auth/react";
import { useQuery } from "@tanstack/react-query";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { fetchProductImages, ProductGalleryImage } from "../api/product-images.api";

export function useProductImages(productId: string) {
  const { data: session } = useSession();
  const axios = useAxiosAuth();

  const query = useQuery<ProductGalleryImage[]>({
    queryKey: ["product-images", productId],
    enabled: !!session?.backendTokens?.accessToken && !!productId,
    queryFn: () => fetchProductImages(axios, productId),
  });

  return {
    images: query.data ?? [],
    isLoading: query.isLoading,
    refetch: query.refetch,
  };
}
