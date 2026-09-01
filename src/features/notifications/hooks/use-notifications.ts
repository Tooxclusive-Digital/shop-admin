"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { Session } from "next-auth";
import type { AxiosInstance } from "axios";
import type {
  Notification,
  NotificationUnreadCount,
} from "../types/notification.type";

export function useGetNotifications(
  session: Session | null,
  axios: AxiosInstance,
  params: { limit?: number; offset?: number } = {},
) {
  const enabled = !!session?.backendTokens?.accessToken;

  return useQuery({
    queryKey: ["notifications", params],
    enabled,
    staleTime: 30_000,
    queryFn: async () => {
      const res = await axios.get("/api/notifications", {
        params: {
          limit: params.limit ?? 20,
          offset: params.offset ?? 0,
        },
      });
      return (res.data.data ?? res.data) as Notification[];
    },
  });
}

export function useGetUnreadCount(
  session: Session | null,
  axios: AxiosInstance,
) {
  const enabled = !!session?.backendTokens?.accessToken;

  return useQuery({
    queryKey: ["notifications", "unread-count"],
    enabled,
    staleTime: 30_000,
    // Pusher is the primary freshness signal — this interval is just a
    // fallback for a dropped/never-connected socket (e.g. Pusher env
    // vars not yet configured, ad blocker, network policy).
    refetchInterval: 60_000,
    queryFn: async () => {
      const res = await axios.get("/api/notifications/unread-count");
      return (res.data.data ?? res.data) as NotificationUnreadCount;
    },
  });
}

export function useMarkNotificationAsRead(axios: AxiosInstance) {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (notificationId: string) => {
      await axios.patch(`/api/notifications/${notificationId}/read`);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["notifications"] });
    },
  });
}

export function useMarkAllNotificationsAsRead(axios: AxiosInstance) {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      await axios.patch("/api/notifications/read-all");
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["notifications"] });
    },
  });
}
