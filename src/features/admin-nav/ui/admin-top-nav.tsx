// features/admin-nav/ui/admin-top-nav.tsx
"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { ExternalLink, Settings } from "lucide-react";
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
import { START_TOUR_EVENT } from "@/features/product-tour/start-tour-event";
import { useSalesView } from "../hooks/use-sales-view";
import {
  SIDEBAR_WIDTH_PX,
  SIDEBAR_WIDTH_ICON_ONLY_PX,
} from "../config/sales-view";
import {
  OVERVIEW_TOUR_ID,
  adminTourSteps,
} from "@/features/product-tour/config/overview-tour.config";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/shared/ui/tooltip";

const ICON_BUTTON =
  "flex size-9 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none";

/**
 * The bar across the top of the admin: which store, search, and three
 * icons. It used to also carry "Sales view" and a solid "View store"
 * button, which stacked over every page's own actions (Import and Add
 * customer sat right under them), a separate envelope for contact emails
 * beside the bell, and "Take a tour". Sales view is now the collapse
 * button in the sidebar's logo row, contact emails show in the bell, and
 * the tour is in the account menu.
 */
export function AdminTopNav() {
  const axios = useAxiosAuth();
  const { data: session } = useSession();
  const { activeStoreId, setActiveStoreId } = useStoreScope();
  const { data: stores = [], isLoading } = useAccessibleStores();

  const { salesView } = useSalesView();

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

  // One cross-page tour, always starting from the nav/sidebar steps —
  // AdminTopNav is mounted on every admin route, so this hook instance
  // (and its resume-on-navigate effect, see useProductTour) is alive
  // throughout the whole tour, including the page navigations it
  // triggers as later steps require a different route. It starts from
  // "Take the tour" in the account menu, which asks through an event.
  const tour = useProductTour(OVERVIEW_TOUR_ID, adminTourSteps);
  const tourRef = useRef(tour);
  useEffect(() => {
    tourRef.current = tour;
  });
  useEffect(() => {
    const start = () => tourRef.current.start();
    window.addEventListener(START_TOUR_EVENT, start);
    return () => window.removeEventListener(START_TOUR_EVENT, start);
  }, []);

  const sidebarWidth = salesView
    ? SIDEBAR_WIDTH_ICON_ONLY_PX
    : SIDEBAR_WIDTH_PX;

  return (
    <div
      className="admin-top-nav fixed top-0 left-0 right-0 z-50 flex items-center gap-3 pl-3 pr-4 bg-card h-[54px] sm:pr-6 transition-[left] duration-150"
      style={
        {
          "--admin-top-nav-left": `${sidebarWidth}px`,
        } as React.CSSProperties
      }
    >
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

      {/* Centre: search across customers, orders, invoices and quotes.
          From lg up, where there's room beside the store name. */}
      {canUseGlobalSearch ? (
        <div className="absolute left-1/2 hidden -translate-x-1/2 lg:block">
          <GlobalSearch />
        </div>
      ) : null}

      <div className="ml-auto flex items-center gap-1">
        {storefrontDomain && (
          <Tooltip>
            <TooltipTrigger asChild>
              <a
                href={`https://${storefrontDomain}`}
                target="_blank"
                rel="noreferrer"
                className={ICON_BUTTON}
                aria-label="View your store (opens in a new tab)"
              >
                <ExternalLink size={19} />
              </a>
            </TooltipTrigger>
            <TooltipContent>View store</TooltipContent>
          </Tooltip>
        )}

        <NotificationBell
          newMessages={canReadContactEmails ? unreadCount : 0}
        />

        {/* Settings lives here rather than in the sidebar: it is a place
            a merchant visits to change something once, not part of the
            daily run of work, and a top-level sidebar row spent on it
            pushed the everyday screens further down. The pages worth
            reaching often (Shipping, Payment Methods, Team) are linked
            directly from the sidebar instead. */}
        <Tooltip>
          <TooltipTrigger asChild>
            <Link
              href="/settings"
              className={ICON_BUTTON}
              aria-label="Settings"
            >
              <Settings size={20} />
            </Link>
          </TooltipTrigger>
          <TooltipContent>Settings</TooltipContent>
        </Tooltip>
      </div>
    </div>
  );
}
