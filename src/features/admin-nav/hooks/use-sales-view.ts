"use client";

import { usePersistedState } from "@/shared/hooks/use-persisted-state";
import { SALES_VIEW_KEY } from "../config/sales-view";

/**
 * Read and flip sales view from anywhere.
 *
 * Separate from useAdminNavMenu so the top nav can toggle the view
 * without also computing the whole menu — badge counts, subscription
 * lookups and permission filtering — which it has no use for.
 *
 * Both hooks read the same key through usePersistedState, which shares
 * one listener map via useSyncExternalStore, so flipping it here
 * re-renders the sidebar in the same tick. No context or provider
 * needed, and it stays consistent across tabs through the storage event.
 */
export function useSalesView() {
  const [salesView, setSalesView] = usePersistedState(SALES_VIEW_KEY, false);
  return { salesView, toggleSalesView: () => setSalesView(!salesView) };
}
