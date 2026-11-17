"use client";

import { useSyncExternalStore } from "react";

/**
 * The full menu opened over a rail page (Point of Sale's "Show full
 * menu"), for this visit only. Kept in memory against the page's path, so
 * leaving the page, or reloading it, brings the rail back.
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
