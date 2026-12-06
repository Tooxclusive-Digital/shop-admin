// features/admin-nav/ui/admin-top-nav.tsx
"use client";

import Link from "next/link";
import Image from "next/image";
import { ExternalLink } from "lucide-react";
import { useSession } from "next-auth/react";
import { useAuthPermissions } from "@/lib/auth/use-permissions";
import { StoreSwitcher } from "./store-select";
import { TopBarSearch } from "./top-bar-search";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { useAccessibleStores } from "@/features/settings/stores/core/hooks/use-accessible-stores";
import { usePrimaryStoreDomain } from "@/features/settings/stores/core/hooks/use-primary-store-domain";
import { useNewContactEmailCount } from "@/features/contact-emails/hooks/use-contact-emails";
import { NotificationBell } from "@/features/notifications/ui/notification-bell";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useNavRail } from "../hooks/use-nav-rail";
import {
  SIDEBAR_WIDTH_PX,
  SIDEBAR_WIDTH_ICON_ONLY_PX,
} from "../config/nav-rail";
import { Button } from "@/shared/ui/button";
import { AssistantAskButton } from "@/features/assistant/panel/assistant-panel";
import { AgentTopBarLink } from "@/features/agent/ui/agent-top-bar-link";

/**
 * The bar across the top of the admin: which store, search, Ask (the AI
 * Assistant's panel, ⌘J), "View store", Temi and the bell. "View store" is a
 * primary button with its label and no icon (it was a bare icon for a
 * while), icon-only on a phone where the bar is tight.
 * Contact emails show in the bell, and the tour is in the account menu.
 */
export function AdminTopNav() {
  const axios = useAxiosAuth();
  const { data: session } = useSession();
  const {
    activeStoreId,
    setActiveStoreId,
    storeLocations,
    currentLocation,
    setCurrentLocationId,
  } = useStoreScope();
  const { data: stores = [], isLoading } = useAccessibleStores();

  const rail = useNavRail();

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

  const sidebarWidth = rail ? SIDEBAR_WIDTH_ICON_ONLY_PX : SIDEBAR_WIDTH_PX;

  return (
    <div
      className="admin-top-nav fixed top-0 left-0 right-0 z-50 flex items-center gap-3 pl-3 pr-4 bg-card h-12 border-b border-border sm:pr-6 transition-[left] duration-150"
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
            // Shops only where the store has them: a warehouse is for
            // stock work, not a place to sell or take orders from.
            locations={storeLocations.filter((l) => l.workHere !== false)}
            locationId={currentLocation?.id ?? null}
            onLocationChange={setCurrentLocationId}
            className="w-40 sm:w-auto sm:min-w-[220px] sm:max-w-[380px]"
          />
        )}
      </div>

      {/* Centre: search across customers, orders, invoices and quotes.
          From lg up, where there's room beside the store name. */}
      {canUseGlobalSearch ? (
        <div className="absolute left-1/2 hidden -translate-x-1/2 lg:block">
          <TopBarSearch />
        </div>
      ) : null}

      <div className="ml-auto flex items-center gap-1">
        <AssistantAskButton />
        {storefrontDomain && (
          <Button asChild size="sm" className="mr-1">
            <a
              href={`https://${storefrontDomain}`}
              target="_blank"
              rel="noreferrer"
              aria-label="View store (opens in a new tab)"
              data-tour="view-store"
            >
              {/* Words only (Tyler, 2026-11-21); the icon stands in for
                  them on a phone, where there's no room for the label. */}
              <ExternalLink className="sm:hidden" />
              <span className="hidden sm:inline">View store</span>
            </a>
          </Button>
        )}

        <AgentTopBarLink />
        <NotificationBell
          newMessages={canReadContactEmails ? unreadCount : 0}
        />
      </div>
    </div>
  );
}
