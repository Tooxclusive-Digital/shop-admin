"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { Session } from "next-auth";
import type { AxiosInstance } from "axios";
import type {
  Notification,
  NotificationUnreadCount,
} from "../types/notification.type";

// The bell follows the selected store: its notifications and those that
// belong to no store. In Greysteed it showed what was going on in Serene
// (Tyler, 2026-11-23).
export function useGetNotifications(
  session: Session | null,
  axios: AxiosInstance,
  params: { limit?: number; offset?: number; storeId?: string | null } = {},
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
          ...(params.storeId ? { storeId: params.storeId } : {}),
        },
      });
      return (res.data.data ?? res.data) as Notification[];
    },
  });
}

export function useGetUnreadCount(
  session: Session | null,
  axios: AxiosInstance,
  storeId?: string | null,
) {
  const enabled = !!session?.backendTokens?.accessToken;

  return useQuery({
    queryKey: ["notifications", "unread-count", storeId ?? "all"],
    enabled,
    staleTime: 30_000,
    // Pusher is the primary freshness signal — this interval is just a
    // fallback for a dropped/never-connected socket (e.g. Pusher env
    // vars not yet configured, ad blocker, network policy).
    refetchInterval: 60_000,
    queryFn: async () => {
      const res = await axios.get("/api/notifications/unread-count", {
        params: storeId ? { storeId } : {},
      });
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

/** Marks the selected store's (and the storeless) as read, not the others. */
export function useMarkAllNotificationsAsRead(
  axios: AxiosInstance,
  storeId?: string | null,
) {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      // No body: with null, axios labels the request as a form
      // (x-www-form-urlencoded) and the backend answers 415.
      await axios.patch("/api/notifications/read-all", undefined, {
        params: storeId ? { storeId } : {},
      });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["notifications"] });
    },
  });
}
