"use client";

import { useSyncExternalStore } from "react";

const QUERY = "(min-width: 768px)";

/** Whether there is room for the editor beside the shop. */
export function useWide() {
  return useSyncExternalStore(
    (onChange) => {
      const media = window.matchMedia(QUERY);
      media.addEventListener("change", onChange);
      return () => media.removeEventListener("change", onChange);
    },
    () => window.matchMedia(QUERY).matches,
    () => true,
  );
}
