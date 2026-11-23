"use client";

import { createPortal } from "react-dom";
import { formatDistanceToNow } from "date-fns";
import { Bell, CheckCheck, ChevronRight, Mail } from "lucide-react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import {
  useGetNotifications,
  useGetUnreadCount,
  useMarkAllNotificationsAsRead,
  useMarkNotificationAsRead,
} from "../hooks/use-notifications";
import { useTabUnreadBadge } from "../hooks/use-tab-unread-badge";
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
const noSubscribe = () => () => {};

export function NotificationBell({
  newMessages = 0,
}: {
  /** New contact-form emails. They used to have their own envelope icon
   * beside the bell, a second red badge for the same "something needs
   * you"; they now show as the first row of this menu. */
  newMessages?: number;
} = {}) {
  const router = useRouter();
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const { activeStoreId } = useStoreScope();

  useRealtimeNotifications(session, axios, activeStoreId);

  const { data: unread } = useGetUnreadCount(session, axios, activeStoreId);
  const { data: notifications = [], refetch: refetchNotifications } =
    useGetNotifications(session, axios, { limit: 6, storeId: activeStoreId });
  const markAsRead = useMarkNotificationAsRead(axios);
  const markAllAsRead = useMarkAllNotificationsAsRead(axios, activeStoreId);

  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<{ top: number; right: number } | null>(
    null,
  );
  // The panel is portalled into document.body, which exists only in the
  // browser: false while rendering on the server, true once hydrated.
  const mounted = useSyncExternalStore(
    noSubscribe,
    () => true,
    () => false,
  );
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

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
  // The same "something needs you" on the browser tab: "(3) Orders" and
  // a dot on its icon, for when the admin is open in a background tab.
  useTabUnreadBadge(count + newMessages);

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
        className="relative flex size-9 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        aria-label={
          count + newMessages > 0
            ? `Notifications, ${count + newMessages} unread`
            : "Notifications"
        }
      >
        <Bell size={20} />
        {/* A dot, not a red count: it says there is something new
            without shouting a number on every page. The counts are in
            the menu. */}
        {count + newMessages > 0 && (
          <span
            aria-hidden
            className="absolute top-1.5 right-1.5 size-2 rounded-full bg-primary ring-2 ring-white"
          />
        )}
      </button>

      {mounted &&
        open &&
        coords &&
        createPortal(
          <div
            ref={panelRef}
            role="menu"
            className="fixed z-50 flex max-h-[70vh] w-80 flex-col overflow-hidden rounded-md border bg-popover shadow-lg sm:w-96"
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
              {newMessages > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    router.push("/contact-emails");
                  }}
                  className="flex w-full cursor-pointer items-center gap-3 border-b px-3 py-2.5 text-left hover:bg-muted"
                >
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-md border text-muted-foreground">
                    <Mail className="size-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-medium text-foreground">
                      {newMessages} new{" "}
                      {newMessages === 1 ? "message" : "messages"}
                    </span>
                    <span className="block text-xs text-muted-foreground">
                      From your store&apos;s contact form
                    </span>
                  </span>
                  <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
                </button>
              )}
              {notifications.length === 0 && newMessages === 0 ? (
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
                    <span className="text-[12px] text-muted-foreground">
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
