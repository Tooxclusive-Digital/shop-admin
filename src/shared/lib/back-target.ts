"use client";

import { useSearchParams } from "next/navigation";

/**
 * Where a page's back button should go.
 *
 * Pages are reached from more than one place — a customer might be opened
 * from the customer list or from a report — so a hardcoded href sends you
 * somewhere you were not. `router.back()` solves that but breaks the
 * other way: on a deep link or a fresh tab there is no history to return
 * to, and the label cannot describe where it goes.
 *
 * So the referring page states its own destination in a `from` param and
 * the arriving page honours it, falling back to its natural parent. That
 * keeps deep links working, keeps the label truthful, and never depends
 * on browser history.
 */
export type BackTarget = { href: string; label: string };

/** Only same-origin app routes are honoured, so `from` cannot be used to
 * bounce someone to another site via a crafted link. */
function isSafeInternalPath(path: string | null): path is string {
  return Boolean(path && path.startsWith("/") && !path.startsWith("//"));
}

export function useBackTarget(fallback: BackTarget): BackTarget {
  const params = useSearchParams();
  const from = params.get("from");
  const fromLabel = params.get("fromLabel");

  if (!isSafeInternalPath(from)) return fallback;

  return {
    href: from,
    label: fromLabel ? `Back to ${fromLabel}` : "Back",
  };
}

/** Builds a link that tells the destination how to get back here. */
export function withBackTarget(
  href: string,
  from: string,
  fromLabel: string,
): string {
  const params = new URLSearchParams({ from, fromLabel });
  return `${href}?${params.toString()}`;
}
