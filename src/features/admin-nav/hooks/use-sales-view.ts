"use client";

import { usePathname, useRouter } from "next/navigation";
import { usePersistedState } from "@/shared/hooks/use-persisted-state";
import { SALES_VIEW_KEY, isRailPath } from "../config/sales-view";
import { isSettingsPath } from "../config/admin-nav.config";

/** Where turning sales view ON drops the merchant — the fast-checkout
 * screen the whole mode exists for, not wherever they happened to be
 * standing when they tapped the toggle. Turning it OFF stays a pure
 * flag flip: there's no equally obvious "go back to" screen, so nothing
 * is navigated on exit. */
const SALES_VIEW_ENTRY_ROUTE = "/sales/transaction";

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
  const router = useRouter();
  const pathname = usePathname();
  const [salesView, setSalesView] = usePersistedState(SALES_VIEW_KEY, false);

  const toggleSalesView = () => {
    const next = !salesView;
    setSalesView(next);
    if (next) router.push(SALES_VIEW_ENTRY_ROUTE);
  };

  // Off while on a settings page, matching useAdminNavMenu: the settings
  // sidebar is always full width, so the content margin must be too.
  // The stored preference is untouched and returns on leaving settings.
  return {
    salesView: salesView && !isSettingsPath(pathname),
    toggleSalesView,
  };
}

/**
 * Whether the sidebar is the narrow icon rail right now: in sales view,
 * or on a page that asks for the room (isRailPath). The content area and
 * the top bar follow the sidebar's width with this.
 */
export function useNavRail() {
  const pathname = usePathname();
  const { salesView } = useSalesView();
  return salesView || (isRailPath(pathname) && !isSettingsPath(pathname));
}
