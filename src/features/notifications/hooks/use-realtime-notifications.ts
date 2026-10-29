"use client";

import { useEffect, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import type { Session } from "next-auth";
import type { AxiosInstance } from "axios";
import type Pusher from "pusher-js";
import type { RealtimeNotificationEvent } from "../types/notification.type";
import { useAuthPermissions } from "@/lib/auth/use-permissions";

let pusherClient: Pusher | null = null;

// One Pusher connection per browser tab, shared across every mount of
// this hook (store switches, page navigations) — connecting/disconnecting
// per-mount would thrash the socket on every store change.
async function getPusherClient(axios: AxiosInstance) {
  if (pusherClient) return pusherClient;

  const key = process.env.NEXT_PUBLIC_PUSHER_APP_KEY;
  const cluster = process.env.NEXT_PUBLIC_PUSHER_CLUSTER;
  if (!key || !cluster) return null;

  const { default: PusherCtor } = await import("pusher-js");

  pusherClient = new PusherCtor(key, {
    cluster,
    authorizer: (channel) => ({
      authorize: async (socketId, callback) => {
        try {
          const res = await axios.post("/api/notifications/pusher/auth", {
            socket_id: socketId,
            channel_name: channel.name,
          });
          // Every backend response is wrapped by ResponseInterceptor as
          // { status: 'success', data: <actual body> } — Pusher needs
          // the inner { auth, channel_data? } object, not the wrapper.
          // Passing the wrapper silently fails auth: the subscription
          // never completes and no event reaches this client, with no
          // error surfaced anywhere (server-side trigger() still
          // succeeds regardless of whether anyone's subscribed).
          callback(null, res.data?.data ?? res.data);
        } catch (err) {
          callback(err as Error, null);
        }
      },
    }),
  });

  return pusherClient;
}

/**
 * Live delivery for the admin bell — subscribes to the active company
 * (and, once a store is selected, store-scoped) Pusher channel, invalidates
 * the notifications queries on every event so the badge/list pick it up
 * immediately instead of waiting for the 60s polling fallback, and shows a
 * toast for the notification itself.
 *
 * Silently does nothing if NEXT_PUBLIC_PUSHER_APP_KEY/CLUSTER aren't set —
 * same "not configured yet" tolerance as the backend's emit() no-op, so
 * this is safe to mount unconditionally before Pusher is set up.
 */
export function useRealtimeNotifications(
  session: Session | null,
  axios: AxiosInstance,
  activeStoreId: string | null,
) {
  const qc = useQueryClient();
  const companyId = session?.user?.companyId ?? null;
  const { permissions } = useAuthPermissions();
  // Refs so the event handler always sees the latest queryClient, user and
  // permissions without needing to resubscribe the channel on every render.
  const qcRef = useRef(qc);
  qcRef.current = qc;
  const viewerRef = useRef({ userId: session?.user?.id, permissions });
  viewerRef.current = { userId: session?.user?.id, permissions };

  useEffect(() => {
    if (!companyId) return;

    let cancelled = false;
    let channelNames: string[] = [];

    const onNotification = (event: RealtimeNotificationEvent) => {
      // The bell refetches from the backend, which shows only what's this
      // person's to see.
      qcRef.current.invalidateQueries({ queryKey: ["notifications"] });

      // Everyone on the store's channel gets every event, so the toast
      // checks the same rule: addressed to me, or company-wide and my
      // role can see it.
      const viewer = viewerRef.current;
      if (event.userId && event.userId !== viewer.userId) return;
      if (event.permission && !viewer.permissions.includes(event.permission)) {
        return;
      }
      toast.info(event.title, {
        description: event.body ?? undefined,
      });
    };

    getPusherClient(axios).then((client) => {
      if (cancelled || !client) return;

      channelNames = [`private-company-${companyId}`];
      if (activeStoreId) {
        channelNames.push(
          `private-company-${companyId}-store-${activeStoreId}`,
        );
      }

      for (const name of channelNames) {
        const channel = client.subscribe(name);
        // Success and per-event logging removed — they fired on every page
        // load and every notification, drowning out anything else in the
        // console. A failed subscription still logs, since that one is
        // actionable: it means notifications silently stop arriving.
        channel.bind("pusher:subscription_error", (err: unknown) => {
          // eslint-disable-next-line no-console
          console.error("[realtime] subscription FAILED:", name, err);
        });
        channel.bind("notification", (event: RealtimeNotificationEvent) => {
          onNotification(event);
        });
      }
    });

    return () => {
      cancelled = true;
      if (!pusherClient) return;
      for (const name of channelNames) {
        pusherClient.unsubscribe(name);
      }
    };
    // axios is the stable module-level singleton from useAxiosAuth —
    // safe to omit; including it would add no real dependency, just noise.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [companyId, activeStoreId]);
}
