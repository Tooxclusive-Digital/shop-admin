"use client";

import { useMemo } from "react";
import { useStoreDomains } from "./use-store-domains";

// Mirrors store-domain-client.tsx's normalizeDomain — kept identical so
// the settings page and any other consumer never disagree on what "the"
// domain for a store is.
function normalizeDomain(input: string) {
  let s = (input || "").trim().toLowerCase();
  s = s.replace(/^https?:\/\//, "");
  s = s.split("/")[0].split("?")[0].split("#")[0];
  s = s.split(":")[0];
  if (s.endsWith(".")) s = s.slice(0, -1);
  if (s.startsWith("www.")) s = s.slice(4);
  return s;
}

/**
 * The store's primary domain (falling back to its first active domain if
 * none is marked primary), as a bare hostname — no protocol. Returns null
 * while loading or if the store has no domain configured yet.
 */
export function usePrimaryStoreDomain(storeId?: string | null) {
  const { domains, isLoading } = useStoreDomains(storeId);

  const domain = useMemo(() => {
    const active = domains.filter((d: any) => !d?.deletedAt);
    const primary = active.find((d: any) => d.isPrimary)?.domain;
    const chosen = primary ?? active[0]?.domain;
    return chosen ? normalizeDomain(chosen) : null;
  }, [domains]);

  return { domain, isLoading };
}
