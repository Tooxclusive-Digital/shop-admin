"use client";

import { useStoreDomains } from "@/features/settings/stores/core/hooks/use-store-domains";

/** Resolves the merchant's live storefront URL from their configured domains. */
export function useLiveStoreUrl(storeId?: string | null) {
  const { domains, isLoading } = useStoreDomains(storeId);

  const primary = domains.find((d) => d.isPrimary) ?? domains[0];
  const url = primary ? `https://${primary.domain}` : null;

  return { url, isLoading };
}
