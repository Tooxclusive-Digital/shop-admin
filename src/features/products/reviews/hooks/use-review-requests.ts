"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useSession } from "next-auth/react";

export type ReviewSettings = {
  pluginEnabled: boolean;
  /** Email customers a review link after an order or appointment. */
  requestEmails: boolean;
  since: string | null;
};

const SETTINGS_KEY = ["reviews", "settings"] as const;

export function useReviewSettings() {
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  return useQuery({
    queryKey: SETTINGS_KEY,
    enabled: !!session?.backendTokens?.accessToken,
    queryFn: async (): Promise<ReviewSettings> => {
      const res = await axios.get("/api/catalog/reviews/settings");
      return res.data.data ?? res.data;
    },
  });
}

export function useSetReviewEmails() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (requestEmails: boolean): Promise<ReviewSettings> => {
      const res = await axios.patch("/api/catalog/reviews/settings", {
        requestEmails,
      });
      return res.data.data ?? res.data;
    },
    onSuccess: (data) => qc.setQueryData(SETTINGS_KEY, data),
  });
}

/** The review link for one finished order or appointment. */
export function useReviewLink() {
  const axios = useAxiosAuth();
  return useMutation({
    mutationFn: async (
      subject: { orderId: string } | { appointmentId: string },
    ): Promise<{ url: string; expiresAt: string }> => {
      const res = await axios.post("/api/catalog/reviews/requests", subject);
      return res.data.data ?? res.data;
    },
  });
}
