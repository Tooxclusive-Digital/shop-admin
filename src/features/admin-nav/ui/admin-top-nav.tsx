// features/admin-nav/ui/admin-top-nav.tsx
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  Mail,
  Compass,
  ExternalLink,
  Settings,
  ShoppingBag,
  X,
} from "lucide-react";
import { useSession } from "next-auth/react";
import { useAuthPermissions } from "@/lib/auth/use-permissions";
import { StoreSwitcher } from "./store-select";
import { GlobalSearch } from "./global-search";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { useAccessibleStores } from "@/features/settings/stores/core/hooks/use-accessible-stores";
import { usePrimaryStoreDomain } from "@/features/settings/stores/core/hooks/use-primary-store-domain";
import { useNewContactEmailCount } from "@/features/contact-emails/hooks/use-contact-emails";
import { NotificationBell } from "@/features/notifications/ui/notification-bell";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useProductTour } from "@/features/product-tour/hooks/use-product-tour";
import { useSalesView } from "../hooks/use-sales-view";
import {
  OVERVIEW_TOUR_ID,
  adminTourSteps,
} from "@/features/product-tour/config/overview-tour.config";

export function AdminTopNav() {
  const axios = useAxiosAuth();
  const { data: session } = useSession();
  const { activeStoreId, setActiveStoreId } = useStoreScope();
  const { data: stores = [], isLoading } = useAccessibleStores();

  const { salesView, toggleSalesView } = useSalesView();

  const { permissions } = useAuthPermissions();
  const canReadContactEmails = permissions.includes("mail.messages.read");

  const role = session?.user?.role ?? null;
  const canUseGlobalSearch = role === "owner" || role === "manager";

  const { data: unreadCount = 0 } = useNewContactEmailCount(
    session,
    axios,
    activeStoreId,
    canReadContactEmails,
  );

  const { domain: storefrontDomain } = usePrimaryStoreDomain(activeStoreId);

  // Starts true (button hidden) so SSR/first paint never shows it before
  // localStorage — unavailable on the server — has actually been read;
  // flips to the real value on mount. A user who's finished the tour
  // once shouldn't keep seeing an invitation to retake it.
  const [tourSeen, setTourSeen] = useState(true);

  // One cross-page tour, always starting from the nav/sidebar steps —
  // AdminTopNav is mounted on every admin route, so this hook instance
  // (and its resume-on-navigate effect, see useProductTour) is alive
  // throughout the whole tour, including the page navigations it
  // triggers as later steps require a different route. onFinished hides
  // the button the moment a manually-triggered tour completes, without
  // needing a page reload to re-check localStorage.
  const tour = useProductTour(OVERVIEW_TOUR_ID, adminTourSteps, {
    onFinished: () => setTourSeen(true),
  });

  // No auto-play — the tour only ever starts from an explicit click on
  // "Take a tour" below. This just resolves the button's real visibility
  // once localStorage (unavailable during SSR) can actually be read.
  useEffect(() => {
    setTourSeen(tour.hasSeenTour());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="fixed top-0 left-0 right-0 z-50 flex items-center gap-3 pl-3 pr-4 bg-white h-16 sm:pr-6 md:left-[255px]">
      {/* Logo — mobile only, where the sidebar (which owns the logo on
          desktop, at its own top) is hidden. */}
      <Link href="/dashboard" className="shrink-0 md:hidden">
        <Image
          src="/salescenta-icon.png"
          alt="Logo"
          width={28}
          height={28}
          priority
        />
      </Link>

      {/* The one store switcher — no longer duplicated in the sidebar. */}
      <div className="min-w-0" data-tour="admin-store-switcher">
        {!isLoading && activeStoreId && (
          <StoreSwitcher
            stores={stores}
            value={activeStoreId}
            onChange={setActiveStoreId}
            className="w-40 sm:w-[220px]"
          />
        )}
      </div>

      {/* Centre: global search — commented out for now
      <div className="absolute hidden -translate-x-1/2 sm:flex left-1/2">
        {canUseGlobalSearch ? <GlobalSearch /> : null}
      </div>
      */}

      {/* Right actions */}
      <div className="flex items-center gap-3 ml-auto sm:gap-4">
        {!tourSeen && (
          <button
            type="button"
            onClick={() => tour.start()}
            className="hidden items-center gap-1.5 rounded-md border px-3 py-1.5 text-sm font-medium text-gray-600 transition-colors hover:border-foreground/30 hover:text-foreground sm:flex"
          >
            <Compass size={16} />
            Take a tour
          </button>
        )}

        {/* Always offered, never hidden behind a permission: the nav it
            controls is already permission-filtered, so this can only
            narrow what someone could reach anyway. Reads "Exit sales
            view" while active — the way out has to be as obvious as the
            way in, or someone is stranded in a nav with no Settings. */}
        <button
          type="button"
          onClick={toggleSalesView}
          aria-pressed={salesView}
          title={
            salesView
              ? "Show the full admin navigation again"
              : "Show only the screens needed to serve a customer"
          }
          className={
            salesView
              ? "flex cursor-pointer items-center gap-1.5 rounded-md border border-foreground/30 bg-foreground px-3 py-1.5 text-sm font-medium text-background transition-colors hover:bg-foreground/90"
              : "hidden cursor-pointer items-center gap-1.5 rounded-md border px-3 py-1.5 text-sm font-medium text-gray-600 transition-colors hover:border-foreground/30 hover:text-foreground sm:flex"
          }
        >
          {salesView ? <X size={16} /> : <ShoppingBag size={16} />}
          {salesView ? "Exit sales view" : "Sales view"}
        </button>

        {storefrontDomain && (
          <a
            href={`https://${storefrontDomain}`}
            target="_blank"
            rel="noreferrer"
            className="hidden cursor-pointer items-center gap-1.5 rounded-md border px-3 py-1.5 text-sm font-medium text-gray-600 transition-colors hover:border-foreground/30 hover:text-foreground sm:flex"
          >
            <ExternalLink size={16} />
            View store
          </a>
        )}

        {canReadContactEmails && (
          <Link
            href="/contact-emails"
            className="relative flex items-center justify-center text-gray-600 hover:text-black"
            aria-label="Contact emails"
          >
            <Mail size={20} />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-4 h-4 px-1 rounded-full bg-red-500 text-white text-[10px] flex items-center justify-center">
                {unreadCount > 99 ? "99+" : unreadCount}
              </span>
            )}
          </Link>
        )}

        <NotificationBell />

        {/* Settings lives here rather than in the sidebar: it is a place
            a merchant visits to change something once, not part of the
            daily run of work, and a top-level sidebar row spent on it
            pushed the everyday screens further down. The pages worth
            reaching often (Shipping, Payment Methods, Team) are linked
            directly from the sidebar instead. */}
        <Link
          href="/settings"
          className="flex items-center justify-center text-gray-600 hover:text-black"
          aria-label="Settings"
        >
          <Settings size={20} />
        </Link>
      </div>
    </div>
  );
}
