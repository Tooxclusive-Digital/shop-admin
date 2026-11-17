"use client";

import { useEffect, useSyncExternalStore } from "react";

/**
 * The full menu opened over a rail page (Point of Sale's "Show full
 * menu"), for this visit only. Kept in memory against the page's path,
 * and forgotten as soon as the person goes to any other page (see
 * useForgetRailExpandedOnLeave), so coming back to the page, or reloading
 * it, brings the rail back.
 */
let expandedPath: string | null = null;
const listeners = new Set<() => void>();

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export function setRailExpanded(path: string | null) {
  if (expandedPath === path) return;
  expandedPath = path;
  listeners.forEach((listener) => listener());
}

/** Whether the full menu is open over this rail page. */
export function useRailExpanded(pathname: string | null): boolean {
  const path = useSyncExternalStore(
    subscribe,
    () => expandedPath,
    () => null,
  );
  return Boolean(pathname) && path === pathname;
}

/**
 * Forgets the full menu once the person leaves the page it was opened
 * on. Without this it outlived the visit: open the full menu on Point of
 * Sale, go to the AI Assistant, come back, and Point of Sale opened wide
 * again instead of as the rail. Mounted once, by AdminMain, which wraps
 * every admin page.
 */
export function useForgetRailExpandedOnLeave(pathname: string | null) {
  useEffect(() => {
    if (expandedPath !== null && expandedPath !== pathname) {
      setRailExpanded(null);
    }
  }, [pathname]);
}
