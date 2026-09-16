"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSession } from "next-auth/react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import {
  fetchOptionValueImages,
  replaceOptionValueImages,
  type OptionValueImageMap,
} from "../api/option-value-images.api";

export function useOptionValueImages(productId?: string) {
  const axios = useAxiosAuth();
  const { data: session } = useSession();
  const qc = useQueryClient();

  const queryKey = ["option-value-images", productId];

  const query = useQuery<OptionValueImageMap>({
    queryKey,
    // A product being created has no id yet, and no images to tag.
    enabled: !!session?.backendTokens?.accessToken && !!productId,
    queryFn: () => fetchOptionValueImages(axios, productId!),
  });

  const save = useMutation({
    mutationFn: ({
      optionValueId,
      imageIds,
    }: {
      optionValueId: string;
      imageIds: string[];
    }) => replaceOptionValueImages(axios, productId!, optionValueId, imageIds),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey });
      // The storefront gallery reads this through the product payload,
      // so the product caches are stale too.
      await qc.invalidateQueries({ queryKey: ["products"] });
    },
  });

  return {
    imagesByValue: query.data ?? {},
    isLoading: query.isLoading,
    save,
  };
}
