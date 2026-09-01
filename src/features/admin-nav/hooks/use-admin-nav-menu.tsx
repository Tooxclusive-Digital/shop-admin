"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import { useAuthPermissions } from "@/lib/auth/use-permissions";
import {
  filterMenu,
  flattenSingleSubMenus,
  isDivider,
  main,
  type BadgeKey,
  type MenuItem,
  type NavItem,
} from "../config/admin-nav.config";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useOrdersTotalCount } from "@/features/orders/hooks/use-orders-total-count";
import { useQuotesTotalCount } from "@/features/quotes/hooks/use-quotes-total-count";
import { useDispatchesCount } from "@/features/inventory/dispatches/hooks/use-dispatches-count";
import { useServices } from "@/features/booking/services/hooks/use-services";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { useGetMySubscription } from "@/features/subscription/hooks/use-subscriptions";
import {
  describeRequiredPlan,
  planHasFeature,
  type PlanName,
} from "@/features/subscription/config/plan-features.map";
import { ENTERPRISE_PLAN_NAME } from "@/features/subscription/config/plan-tier";

export const isLinkOrDescendant = (
  pathname: string,
  link?: string,
  exact?: boolean,
) =>
  !!link &&
  (exact
    ? pathname === link
    : pathname === link || pathname.startsWith(link + "/"));

export const ENTERPRISE_CONTACT_EMAIL = "billing@salescenta.com";

export function isEnterpriseLocked(item: NavItem) {
  return (
    item.lockReason === "plan" && item.requiredPlan === ENTERPRISE_PLAN_NAME
  );
}

export function lockTooltipText(item: NavItem) {
  if (item.lockReason === "suspended")
    return "Renew your subscription to unlock";
  if (isEnterpriseLocked(item))
    return `Enterprise plan — contact ${ENTERPRISE_CONTACT_EMAIL} to enable`;
  return `Requires the ${describeRequiredPlan(item.requiredPlan as PlanName)}`;
}

// Bookings is vertical-specific (only services/appointment merchants use
// it) — it stays low in the list by default so it doesn't clutter the nav
// for everyone else who's entitled to it but doesn't use it, and only
// gets promoted to sit next to Products once the merchant has actually
// set up a service (a real usage signal, not just plan entitlement).
function promoteBookingsIfInUse(
  menu: MenuItem[],
  hasServices: boolean,
): MenuItem[] {
  if (!hasServices) return menu;

  const bookingsIndex = menu.findIndex(
    (item) => !isDivider(item) && item.title === "Bookings",
  );
  const productsIndex = menu.findIndex(
    (item) => !isDivider(item) && item.title === "Products",
  );
  if (bookingsIndex === -1 || productsIndex === -1) return menu;
  if (bookingsIndex <= productsIndex) return menu; // already promoted

  const next = [...menu];
  const [bookings] = next.splice(bookingsIndex, 1);
  next.splice(productsIndex + 1, 0, bookings);
  return next;
}

/**
 * Single source of truth for "what does the nav actually contain right
 * now" — badge counts, plan/permission locking, and the accordion
 * open/close state. Shared by AdminSidebar (desktop) and MobileMoreNav
 * (mobile "More" sheet) so the two can never visually or behaviorally
 * diverge again — previously MobileMoreNav had its own, much simpler
 * computation and was missing the Bookings visibility gate entirely.
 */
export function useAdminNavMenu() {
  const { data: session } = useSession();
  const { activeStoreId } = useStoreScope();
  const axios = useAxiosAuth();
  const pathname = usePathname();

  const { permissions: userPermissions } = useAuthPermissions();
  const canReadOrders = userPermissions.includes("orders.read");
  const canReadQuotes = userPermissions.includes("quotes.read");
  const canReadInventory = userPermissions.includes("inventory.read");

  const { data: ordersCount = 0 } = useOrdersTotalCount(
    session,
    axios,
    activeStoreId,
    canReadOrders,
  );
  const { data: quotesCount = 0 } = useQuotesTotalCount(
    session,
    axios,
    activeStoreId,
    canReadQuotes,
  );
  const { data: dispatchesCount = 0 } = useDispatchesCount(
    session,
    axios,
    activeStoreId,
    canReadInventory,
  );
  const { data: subscription } = useGetMySubscription(session, axios);

  const planName =
    subscription?.status === "trialing"
      ? "Pro"
      : (subscription?.plan.name ?? "Free");

  // Only fetch when the plan could even show Bookings — avoids a wasted
  // request for merchants who'll never see the section regardless.
  const canUseBookings = planHasFeature(planName, "bookings");
  const { services: bookingServices } = useServices(
    canUseBookings ? session : null,
    canUseBookings ? activeStoreId : null,
  );
  const hasServices = bookingServices.length > 0;

  // Bookings is a per-company entitlement on top of the plan tier, not tied
  // to the storefront theme — hide the nav entry point until it's turned on
  // for this company. This is a hide, not a plan-style "locked" state, since
  // it isn't a purchase a merchant can make from here.
  const bookingsEnabled = subscription?.bookingsEnabled === true;

  const menuForCompany = useMemo(
    () =>
      bookingsEnabled
        ? main
        : main.filter((item) => isDivider(item) || item.title !== "Bookings"),
    [bookingsEnabled],
  );

  const filteredMenu = useMemo(
    () =>
      promoteBookingsIfInUse(
        flattenSingleSubMenus(
          filterMenu(menuForCompany, userPermissions, planName, subscription),
        ),
        hasServices,
      ),
    [menuForCompany, userPermissions, planName, subscription, hasServices],
  );

  // ── Badge counts keyed by BadgeKey ────────────────────────
  const badgeCounts: Record<BadgeKey, number> = useMemo(
    () => ({
      ordersCount: canReadOrders ? ordersCount : 0,
      quotesCount: canReadQuotes ? quotesCount : 0,
      dispatchesCount: canReadInventory ? dispatchesCount : 0,
    }),
    [
      canReadOrders,
      ordersCount,
      canReadQuotes,
      quotesCount,
      canReadInventory,
      dispatchesCount,
    ],
  );

  const getItemBadge = (item: NavItem): number | null => {
    if (!item.badgeKey) return null;
    const count = badgeCounts[item.badgeKey];
    return count > 0 ? count : null;
  };

  // ── Active section tracking ───────────────────────────────
  const activeSectionTitle = useMemo(() => {
    for (const item of filteredMenu) {
      if (isDivider(item)) continue;
      const hasActiveSub = (item.subItems ?? []).some(
        (s) =>
          !isDivider(s) &&
          isLinkOrDescendant(
            pathname,
            (s as NavItem).link,
            (s as NavItem).exact,
          ),
      );
      if (hasActiveSub) return item.title;
    }
    return null;
  }, [filteredMenu, pathname]);

  const [openSection, setOpenSection] = useState<string | null>(
    activeSectionTitle,
  );

  useEffect(() => {
    if (activeSectionTitle) {
      setOpenSection(activeSectionTitle);
      return;
    }
    const activeTopNoSub = filteredMenu.find(
      (m) =>
        !isDivider(m) &&
        !(m as NavItem).subItems?.length &&
        isLinkOrDescendant(pathname, (m as NavItem).link, (m as NavItem).exact),
    );
    if (activeTopNoSub) setOpenSection(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeSectionTitle, filteredMenu, pathname]);

  // Each toggleable section registers its own DOM node here so opening one
  // can scroll it into view — without this, expanding a section low in a
  // long "More" list (or one whose newly-revealed children run past the
  // bottom edge) leaves the new content below the fold with no indication
  // it opened at all, short of the merchant manually scrolling to find it.
  const sectionRefs = useRef(new Map<string, HTMLDivElement | null>());

  const toggleSection = (title: string) => {
    setOpenSection((prev) => {
      const next = prev === title ? null : title;
      if (next) {
        // Deferred a tick so this runs after the accordion's expand
        // animation has started laying out, not against the pre-expand
        // (collapsed) height.
        requestAnimationFrame(() => {
          sectionRefs.current
            .get(title)
            ?.scrollIntoView({ block: "nearest", behavior: "smooth" });
        });
      }
      return next;
    });
  };

  return {
    pathname,
    filteredMenu,
    getItemBadge,
    openSection,
    toggleSection,
    sectionRefs,
  };
}
