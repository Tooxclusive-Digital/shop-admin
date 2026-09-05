import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useSession } from "next-auth/react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { getApiErrorMessage } from "@/shared/lib/get-api-error-message";

export type ActiveSupportAccess = {
  id: string;
  reason: string;
  consentedAt: string;
  sessionExpiresAt: string;
};

/**
 * The support session currently running in this account, if any.
 *
 * Polled rather than fetched once: a merchant who grants access from
 * their phone and then sits on the dashboard should see the banner appear
 * without reloading, and see it go when they revoke.
 */
export function useActiveSupportAccess() {
  const { data: session } = useSession();
  const axios = useAxiosAuth();

  return useQuery({
    queryKey: ["support-access", "active"],
    enabled: !!session?.backendTokens?.accessToken,
    refetchInterval: 60_000,
    queryFn: async (): Promise<ActiveSupportAccess | null> => {
      const res = await axios.get("/api/account/support-access/active");
      return res.data?.data ?? null;
    },
  });
}

export function useRevokeSupportAccess() {
  const axios = useAxiosAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (grantId: string) => {
      const res = await axios.post(
        `/api/account/support-access/${grantId}/revoke`,
      );
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["support-access"] });
    },
    onError: (error) => {
      throw new Error(getApiErrorMessage(error));
    },
  });
}
