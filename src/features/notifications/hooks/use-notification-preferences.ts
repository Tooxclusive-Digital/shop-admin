"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSession } from "next-auth/react";
import { toast } from "sonner";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { extractErrorMessage } from "@/shared/utils/error-handler";
import type {
  NotificationCategory,
  NotificationPreference,
} from "../types/notification-preference.type";

const KEY = ["notifications", "preferences"];

/** Your own email and push choices, per category. */
export function useNotificationPreferences() {
  const axios = useAxiosAuth();
  const { data: session } = useSession();

  return useQuery({
    queryKey: KEY,
    enabled: !!session?.backendTokens?.accessToken,
    queryFn: async () => {
      const res = await axios.get("/api/notifications/preferences");
      return res.data.data as NotificationPreference[];
    },
  });
}

/**
 * Flips one switch. The switch moves straight away and moves back if the
 * save fails, so a row of switches feels instant.
 */
export function useUpdateNotificationPreference() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (input: {
      category: NotificationCategory;
      email?: boolean;
      push?: boolean;
    }) => {
      const { category, ...changes } = input;
      const res = await axios.patch(
        `/api/notifications/preferences/${category}`,
        changes,
      );
      return res.data.data as NotificationPreference;
    },
    onMutate: async ({ category, ...changes }) => {
      await qc.cancelQueries({ queryKey: KEY });
      const previous = qc.getQueryData<NotificationPreference[]>(KEY);
      qc.setQueryData<NotificationPreference[]>(KEY, (rows) =>
        rows?.map((r) => (r.category === category ? { ...r, ...changes } : r)),
      );
      return { previous };
    },
    onError: (error, _input, context) => {
      if (context?.previous) qc.setQueryData(KEY, context.previous);
      toast.error(extractErrorMessage(error));
    },
    onSettled: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}
