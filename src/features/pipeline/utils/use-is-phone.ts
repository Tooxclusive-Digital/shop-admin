"use client";

import { useSyncExternalStore } from "react";

// Tailwind's md breakpoint: below it the admin is in its phone layout.
const QUERY = "(max-width: 767.98px)";

const subscribe = (onChange: () => void) => {
  const media = window.matchMedia(QUERY);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
};

/**
 * Whether the window is phone-width, for layouts that are different
 * components rather than restyled ones. The server renders the desktop
 * layout; a phone switches on hydration.
 */
export function useIsPhone() {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(QUERY).matches,
    () => false,
  );
}
