"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSession } from "next-auth/react";
import { toast } from "sonner";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { extractErrorMessage } from "@/shared/utils/error-handler";
import type { StoreEmailRecipient } from "@/features/notifications/types/notification-preference.type";

const key = (storeId: string) => ["store-email-recipients", storeId];

/** Who gets this store's emails besides the store's own address. */
export function useStoreEmailRecipients(storeId: string) {
  const axios = useAxiosAuth();
  const { data: session } = useSession();
  const qc = useQueryClient();

  const query = useQuery({
    queryKey: key(storeId),
    enabled: !!session?.backendTokens?.accessToken && !!storeId,
    queryFn: async () => {
      const res = await axios.get(
        `/api/notifications/stores/${storeId}/recipients`,
      );
      return res.data.data as StoreEmailRecipient[];
    },
  });

  const add = useMutation({
    mutationFn: async (input: { userId: string } | { email: string }) => {
      await axios.post(
        `/api/notifications/stores/${storeId}/recipients`,
        input,
      );
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: key(storeId) }),
    onError: (error) => toast.error(extractErrorMessage(error)),
  });

  const remove = useMutation({
    mutationFn: async (recipientId: string) => {
      await axios.delete(
        `/api/notifications/stores/${storeId}/recipients/${recipientId}`,
      );
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: key(storeId) }),
    onError: (error) => toast.error(extractErrorMessage(error)),
  });

  return {
    recipients: query.data ?? [],
    isLoading: query.isLoading,
    add,
    remove,
  };
}
