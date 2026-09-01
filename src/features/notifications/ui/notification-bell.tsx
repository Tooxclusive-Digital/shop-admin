"use client";

import { createPortal } from "react-dom";
import { formatDistanceToNow } from "date-fns";
import { Bell, CheckCheck } from "lucide-react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import {
  useGetNotifications,
  useGetUnreadCount,
  useMarkAllNotificationsAsRead,
  useMarkNotificationAsRead,
} from "../hooks/use-notifications";
import { useRealtimeNotifications } from "../hooks/use-realtime-notifications";
import { notificationRoute } from "../lib/notification-route";
import type { Notification } from "../types/notification.type";

/**
 * The admin bell — a self-contained trigger + portaled panel, following
 * the same pattern as SidebarUserMenu (no dropdown-menu primitive; a
 * plain fixed-position panel in document.body, since the top nav has no
 * overflow-hidden ancestor to worry about but this keeps both account/
 * notification popovers consistent). Backed by the existing mobile
 * notifications endpoints — nothing new on the read side, only the
 * Pusher subscription (useRealtimeNotifications) is admin-specific.
 */
export function NotificationBell() {
  const router = useRouter();
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const { activeStoreId } = useStoreScope();

  useRealtimeNotifications(session, axios, activeStoreId);

  const { data: unread } = useGetUnreadCount(session, axios);
  const { data: notifications = [], refetch: refetchNotifications } =
    useGetNotifications(session, axios, { limit: 6 });
  const markAsRead = useMarkNotificationAsRead(axios);
  const markAllAsRead = useMarkAllNotificationsAsRead(axios);

  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<{ top: number; right: number } | null>(
    null,
  );
  const [mounted, setMounted] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  const openPanel = () => {
    const rect = triggerRef.current?.getBoundingClientRect();
    if (rect) {
      setCoords({
        top: rect.bottom + 8,
        right: window.innerWidth - rect.right,
      });
    }
    setOpen(true);
    // staleTime (30s) can otherwise serve a cached list from before a
    // Pusher-invalidated refetch has actually landed — force a fresh
    // read every time the panel is opened rather than trusting timing.
    refetchNotifications();
  };

  useEffect(() => {
    if (!open) return;

    const close = () => setOpen(false);
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (
        !triggerRef.current?.contains(target) &&
        !panelRef.current?.contains(target)
      ) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
    };
  }, [open]);

  const count = unread?.count ?? 0;

  const handleNotificationClick = (n: Notification) => {
    if (!n.readAt) markAsRead.mutate(n.id);

    const route = notificationRoute(n);
    if (route) {
      setOpen(false);
      router.push(route);
    }
  };

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => (open ? setOpen(false) : openPanel())}
        className="relative flex cursor-pointer items-center justify-center text-gray-600 hover:text-black"
        aria-label="Notifications"
      >
        <Bell size={20} />
        {count > 0 && (
          <span className="absolute -top-1 -right-1 min-w-4 h-4 px-1 rounded-full bg-red-500 text-white text-[10px] flex items-center justify-center">
            {count > 99 ? "99+" : count}
          </span>
        )}
      </button>

      {mounted &&
        open &&
        coords &&
        createPortal(
          <div
            ref={panelRef}
            role="menu"
            className="fixed z-50 flex max-h-[70vh] w-80 flex-col overflow-hidden rounded-md border bg-white shadow-lg sm:w-96"
            style={{ top: coords.top, right: coords.right }}
          >
            <div className="flex items-center justify-between border-b px-3 py-2.5">
              <span className="text-sm font-semibold text-foreground">
                Notifications
              </span>
              {count > 0 && (
                <button
                  type="button"
                  onClick={() => markAllAsRead.mutate()}
                  className="flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground"
                >
                  <CheckCheck className="h-3.5 w-3.5" />
                  Mark all read
                </button>
              )}
            </div>

            <div className="flex-1 overflow-y-auto">
              {notifications.length === 0 ? (
                <div className="flex flex-col items-center gap-2 px-4 py-10 text-center">
                  <Bell className="h-6 w-6 text-muted-foreground" />
                  <span className="text-sm text-muted-foreground">
                    No notifications yet
                  </span>
                </div>
              ) : (
                notifications.map((n) => (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => handleNotificationClick(n)}
                    className={`flex w-full cursor-pointer flex-col gap-0.5 border-b px-3 py-2.5 text-left last:border-b-0 hover:bg-muted ${
                      n.readAt ? "" : "bg-blue-50/60"
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      {!n.readAt && (
                        <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-blue-600" />
                      )}
                      <span className="truncate text-sm font-medium text-foreground">
                        {n.title}
                      </span>
                    </div>
                    {n.body && (
                      <span className="line-clamp-2 text-xs text-muted-foreground">
                        {n.body}
                      </span>
                    )}
                    <span className="text-[11px] text-muted-foreground">
                      {formatDistanceToNow(new Date(n.createdAt), {
                        addSuffix: true,
                      })}
                    </span>
                  </button>
                ))
              )}
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
