"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import { useAuthPermissions } from "@/lib/auth/use-permissions";
import {
  filterMenu,
  flattenSingleSubMenus,
  isDivider,
  isSettingsPath,
  main,
  type BadgeKey,
  type MenuItem,
  type NavItem,
} from "../config/admin-nav.config";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import type { PluginKey } from "@/features/settings/plugins/types/plugin.type";
import { useOrdersTotalCount } from "@/features/orders/hooks/use-orders-total-count";
import { useFollowUpsDueCount } from "@/features/pipeline/hooks/use-pipeline";
import { useAutomationsWaiting } from "@/features/automations/hooks/use-automations";
import { useQuotesTotalCount } from "@/features/quotes/hooks/use-quotes-total-count";
import { useDispatchesCount } from "@/features/inventory/dispatches/hooks/use-dispatches-count";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import {
  INBOX_BADGE_MS,
  useInboxCounts,
} from "@/features/inbox/hooks/use-inbox";
import { useListLocation } from "@/features/location-access/list-location-filter";
import { useNavContext } from "./use-nav-context";
import { useSettingsMenu } from "./use-settings-menu";
import { useBookingsEnabled } from "@/features/subscription/hooks/use-plan-feature";
import {
  describeRequiredPlan,
  type PlanName,
} from "@/features/subscription/config/plan-features.map";
import {
  ENTERPRISE_PLAN_NAME,
  isEnterprisePlan,
} from "@/features/subscription/config/plan-tier";
import { useNavRail } from "./use-nav-rail";

export const isLinkOrDescendant = (
  pathname: string,
  link?: string,
  exact?: boolean,
) =>
  !!link &&
  (exact
    ? pathname === link
    : pathname === link || pathname.startsWith(link + "/"));

/** Whether a row is the one you're on: its page, one under it, or another
 *  page that's still its own (alsoActiveOn). */
export const isRowActive = (pathname: string, item: NavItem) =>
  isLinkOrDescendant(pathname, item.link, item.exact) ||
  !!item.alsoActiveOn?.some((link) => isLinkOrDescendant(pathname, link));

export const ENTERPRISE_CONTACT_EMAIL = "billing@salescenta.com";

/** Where "← Settings" goes back to: the last page outside settings, kept
 *  per tab. Falls back to the dashboard. */
export const LAST_PAGE_OUTSIDE_SETTINGS_KEY =
  "admin:last-page-outside-settings";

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

/**
 * Places the booking rows, for a store that takes bookings.
 *
 * Schedule and Services come out of the Bookings group as rows of their
 * own: the schedule is the screen a bookings business opens every
 * morning, so it is never a click inside a group.
 *
 * - Bookings only (no products yet): straight after Home and the AI
 *   Assistant's group, ahead of everything else.
 * - Bookings and products: a labelled Bookings block, then a labelled
 *   Products block (Products and Inventory), so the two halves of the
 *   business read apart.
 *
 * Driven by the entitlement rather than by having services yet: burying
 * the rows until a service exists hides the screen needed to create one.
 * The config keeps its nested shape; this is a render-time reshape.
 */
export function arrangeBookings(
  menu: MenuItem[],
  enabled: boolean,
  bookingsOnly: boolean,
): MenuItem[] {
  if (!enabled) return menu;

  const bookingsIndex = menu.findIndex(
    (item) => !isDivider(item) && item.title === "Bookings",
  );
  if (bookingsIndex === -1) return menu;

  const bookings = menu[bookingsIndex];
  if (isDivider(bookings) || !bookings.subItems?.length) return menu;

  const next = [...menu];
  next.splice(bookingsIndex, 1);
  const rows = bookings.subItems;
  const indexOf = (title: string) =>
    next.findIndex((item) => !isDivider(item) && item.title === title);

  if (bookingsOnly) {
    // Under Home and Chats, so they stay together at the top.
    const chats = indexOf("Chats");
    const at = (chats === -1 ? indexOf("Home") : chats) + 1;
    next.splice(at, 0, ...rows);
    return next;
  }

  const products = indexOf("Products");
  const at = products === -1 ? indexOf("Customers") + 1 : products;
  next.splice(
    at,
    0,
    { type: "divider", title: "Bookings" },
    ...rows,
    ...(products === -1
      ? []
      : [{ type: "divider" as const, title: "Products" }]),
  );
  // A gap after the Products block (Products and Inventory) keeps what
  // follows, Customers first, from reading as part of the section just
  // labelled. (Further down, the Plugins heading makes its own break.)
  const after = ["Customers", "Discounts", "Analytics", "Finance"]
    .map(indexOf)
    .find((i) => i > products);
  if (products !== -1 && after !== undefined) {
    next.splice(after, 0, {
      type: "divider",
      title: "",
      name: "after-products",
    });
  }
  return next;
}

/**
 * The "Plugins ›" heading over the features a merchant turns on (Sales
 * CRM, Payment Links, Loyalty, Reviews…). It opens the Plugins page
 * for people who can open it, and for them it shows even with nothing
 * turned on yet, since that's where they find more, as Shopify's "Apps"
 * does. For anyone else it's a plain label over whatever they can see,
 * or gone when that's nothing (filterMenu has already dropped it then).
 */
export function withPluginsHeading(
  menu: MenuItem[],
  canOpenPlugins: boolean,
): MenuItem[] {
  const at = menu.findIndex(
    (item) => isDivider(item) && item.name === "plugins",
  );
  if (at === -1) {
    return canOpenPlugins
      ? [
          ...menu,
          {
            type: "divider",
            title: "Plugins",
            name: "plugins",
            link: "/plugins",
          },
        ]
      : menu;
  }
  if (canOpenPlugins) return menu;
  const next = [...menu];
  next[at] = { ...(menu[at] as MenuItem), link: undefined } as MenuItem;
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
  // One answer for the sidebar, the page and the top bar (useNavRail):
  // a rail page, or the AI Assistant's panel open beside the page.
  const navRail = useNavRail();

  const { permissions: userPermissions } = useAuthPermissions();
  const { items: settingsMenuItems } = useSettingsMenu();

  // On a settings page the sidebar lists settings instead of the main
  // nav (AdminSidebar). Remember where the merchant was before, so the
  // back arrow returns there rather than to the dashboard.
  const inSettings = isSettingsPath(pathname);
  useEffect(() => {
    if (inSettings) return;
    try {
      sessionStorage.setItem(LAST_PAGE_OUTSIDE_SETTINGS_KEY, pathname);
    } catch {
      // Private mode or blocked storage: the back arrow falls back to the
      // dashboard.
    }
  }, [inSettings, pathname]);

  const canReadOrders = userPermissions.includes("orders.read");
  const canReadQuotes = userPermissions.includes("quotes.read");
  const canReadInventory = userPermissions.includes("inventory.read");
  const canReadDeals = userPermissions.includes("deals.read");
  const canReadInbox = userPermissions.includes("inbox.read");

  // Counted at the location the lists open on (where the person is
  // working), so Quotes shows no number in Abuja when Abuja has none.
  const { locationId: listLocationId } = useListLocation();
  const { data: ordersCount = 0 } = useOrdersTotalCount(
    session,
    axios,
    activeStoreId,
    canReadOrders,
    listLocationId,
  );
  const { data: quotesCount = 0 } = useQuotesTotalCount(
    session,
    axios,
    activeStoreId,
    canReadQuotes,
    listLocationId,
  );
  const { data: dispatchesCount = 0 } = useDispatchesCount(
    session,
    axios,
    activeStoreId,
    canReadInventory,
  );
  // One call for plan, bookings, plugins and capabilities — see
  // use-nav-context.ts for why these used to be four.
  const { data: nav } = useNavContext(session, axios);

  // Asked only once the company is known to have Follow-ups.
  const followUpsOn = nav?.plugins?.follow_ups === true && canReadDeals;
  const { data: followUpsDue = 0 } = useFollowUpsDueCount(followUpsOn);

  // Automations: owners and managers only (Tyler, 2026-12-31). By role,
  // since an accountant has every permission a manager does. Hidden until
  // the role is known, so it never flashes up for anyone else.
  const seesAutomations = nav?.role === "owner" || nav?.role === "manager";
  const { data: automationsWaiting = 0 } = useAutomationsWaiting(
    activeStoreId,
    seesAutomations,
  );

  const planName =
    nav?.plan.status === "trialing" ? "Pro" : (nav?.plan.name ?? "Free");

  // Bookings is a per-company entitlement on top of the plan tier, not tied
  // to the storefront theme — hide the nav entry point until it's turned on
  // for this company. This is a hide, not a plan-style "locked" state, since
  // it isn't a purchase a merchant can make from here.
  // Per store: Bookings shows for the store picked in the switcher.
  const { bookingsEnabled } = useBookingsEnabled();

  // The product side of the app, hidden for a merchant who has no use
  // for it: a consultant taking appointments should not wade past
  // Inventory, Reviews and Abandoned Carts to reach their calendar.
  //
  // Both conditions, not either. Bookings alone is too blunt — a salon
  // selling shampoo has bookings AND products, and hiding its stock
  // would be worse than showing it. A product count alone is too blunt
  // the other way — a retail merchant on day one has no products yet,
  // and that is exactly when they need Inventory to set the shop up. Only the overlap, a bookings merchant with nothing to
  // sell, is reliably clutter; it un-hides itself the moment they add a
  // first product.
  //
  // Products itself is deliberately absent: it is the door, and hiding
  // it would leave no way to add that first product.
  //
  // Distinct from the plugin check below, and both apply. This asks
  // whether a feature has any use for this merchant today. A plugin
  // asks whether they want it at all, and only they can answer that.
  //
  // Collections is deliberately absent: a merchant can group things
  // before there is anything to group, and it reads as part of setting
  // the shop up rather than as reporting on stock that does not exist.
  const PRODUCT_SIDE = [
    // The till sells products: with none, there is nothing to ring up.
    "Point of Sale",
    "Bundles",
    "Inventory",
    // Abandoned Carts is deliberately absent: it is a plugin now, and a
    // merchant who has not turned recovery on never accumulates carts to
    // look at, so the stock check would only ever agree with it.
    // Reviews is deliberately absent: a review can be of a booked
    // service too, so a bookings-only store has use for it.
    // A payment link is for selling something ad hoc, where a booking is
    // paid against an appointment.
    "Payment Links",
  ];

  // From /subscriptions/me, which the nav already waits on — no request
  // of its own. Undefined while that call is in flight, and treated as
  // "has products" so nothing flickers away on load.
  const hasProducts = nav?.capabilities.hasProducts !== false;
  const hidesProductSide = bookingsEnabled && !hasProducts;

  // Transfers move stock between locations, so one location means an
  // empty form. The plan gate (multiLocation) only says the feature is
  // available — a different question from whether it can do anything.
  // Same "undefined counts as show" rule as above.
  const hidesTransfers = nav?.capabilities.hasMultipleLocations === false;

  // Enterprise is paid out by its own Paystack account; hidden until the plan loads so it never flashes up for them.
  const hidesPayouts = !nav || isEnterprisePlan(nav.plan.name);

  // Features a merchant opts into rather than ones we assume — a shop
  // selling handmade goods never prints a barcode, a consultant taking
  // appointments never sends a campaign. Like bookings above this is a
  // hide rather than a plan-style "locked" state: it is the merchant's
  // own choice, not a purchase, and it is reversible from Settings →
  // Features. Titles must match admin-nav.config.tsx exactly.
  const plugins = nav?.plugins;
  const PLUGIN_TITLES: Record<string, PluginKey> = {
    Bundles: "bundles",
    Loyalty: "loyalty",
    "Payment Links": "payment_links",
    Campaigns: "campaigns",
    // The row's title, "Blog posts": keyed "Blog" this never matched, so
    // the row stayed with the plugin off.
    "Blog posts": "blog",
    Invoices: "invoicing",
    "Abandoned Carts": "abandoned_carts",
    Reviews: "reviews",
    Deliveries: "deliveries",
  };

  // Chats, once there's something to chat about: the store has an agent, a
  // connected Instagram or any chat. Hidden while that's unknown, so it
  // never flashes up for a store that doesn't use it.
  const { data: inbox } = useInboxCounts(
    activeStoreId ?? undefined,
    canReadInbox,
    INBOX_BADGE_MS,
  );
  const hidesChats =
    !inbox ||
    (!inbox.agentProfile &&
      inbox.all === 0 &&
      !inbox.channels?.includes("instagram"));

  const menuForCompany = useMemo(() => {
    const keep = (title: string) => {
      if (hidesChats && title === "Chats") return false;
      if (!bookingsEnabled && title === "Bookings") return false;
      if (hidesProductSide && PRODUCT_SIDE.includes(title)) return false;
      if (hidesTransfers && title === "Transfers") return false;
      // Matched by title: the row is "Payout" (it was "Payouts" under Sales).
      if (hidesPayouts && title === "Payout") return false;

      // A paid add-on most companies don't have, so it waits for the
      // answer rather than flashing up for everyone while it loads.
      if (title === "Sales CRM") return plugins?.follow_ups === true;
      if (title === "Automations") return seesAutomations;

      // Undefined while the request is in flight, which keeps the entry
      // visible — a nav item that vanishes a beat after load is worse
      // than one that appears a beat late.
      const pluginKey = PLUGIN_TITLES[title];
      if (pluginKey && plugins) {
        if (plugins[pluginKey] === false) return false;
      }

      return true;
    };

    return main
      .filter((item) => isDivider(item) || keep(item.title))
      .map((item) => {
        // Collections and Bundles are subItems of Products, not
        // top-level entries, so filtering the outer list alone left
        // them on screen.
        if (isDivider(item) || !item.subItems) return item;
        const subItems = item.subItems.filter((sub) => keep(sub.title));
        return subItems.length === item.subItems.length
          ? item
          : { ...item, subItems };
      });
    // PLUGIN_TITLES and the two title lists are module-level constants
    // in all but name — recreated each render, but never changing — so
    // depending on them would only defeat the memo.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    bookingsEnabled,
    hidesProductSide,
    hidesTransfers,
    hidesPayouts,
    plugins,
    hidesChats,
    seesAutomations,
  ]);

  // Everything this person may open.
  const companyMenu = useMemo(
    () =>
      arrangeBookings(
        flattenSingleSubMenus(
          filterMenu(
            menuForCompany,
            userPermissions,
            planName,
            // filterMenu only reads what isSubscriptionUsable needs.
            nav
              ? {
                  status: nav.plan.status ?? "",
                  currentPeriodEnd: nav.plan.currentPeriodEnd,
                  trialEndsAt: nav.plan.trialEndsAt,
                }
              : null,
          ),
        ),
        bookingsEnabled,
        hidesProductSide,
      ),
    [
      menuForCompany,
      userPermissions,
      planName,
      nav,
      bookingsEnabled,
      hidesProductSide,
    ],
  );

  // The Plugins heading opens the Plugins page for people whose Settings
  // list has it.
  const canOpenPlugins = settingsMenuItems.some(
    (item) => item.link === "/plugins" && !item.locked,
  );
  const filteredMenu = useMemo(
    () => withPluginsHeading(companyMenu, canOpenPlugins),
    [companyMenu, canOpenPlugins],
  );

  // The links this person can open, in the main nav or Settings (Temi
  // included), whatever view they're in: the guided tours list only the
  // tours these allow.
  const openLinks = useMemo(() => {
    const links: string[] = [];
    const walk = (items: readonly MenuItem[]) => {
      for (const item of items) {
        if (isDivider(item) || item.locked) continue;
        if (item.link) links.push(item.link);
        if (item.subItems) walk(item.subItems);
      }
    };
    walk(companyMenu);
    walk(settingsMenuItems);
    return links;
  }, [companyMenu, settingsMenuItems]);

  // ── Badge counts keyed by BadgeKey ────────────────────────
  const badgeCounts: Record<BadgeKey, number> = useMemo(
    () => ({
      ordersCount: canReadOrders ? ordersCount : 0,
      quotesCount: canReadQuotes ? quotesCount : 0,
      dispatchesCount: canReadInventory ? dispatchesCount : 0,
      followUpsDue: followUpsOn ? followUpsDue : 0,
      automationsWaiting: seesAutomations ? automationsWaiting : 0,
      chatsNeedingYou: canReadInbox ? (inbox?.needs ?? 0) : 0,
    }),
    [
      canReadOrders,
      ordersCount,
      canReadQuotes,
      quotesCount,
      canReadInventory,
      dispatchesCount,
      followUpsOn,
      followUpsDue,
      seesAutomations,
      automationsWaiting,
      canReadInbox,
      inbox?.needs,
    ],
  );

  const getItemBadge = (item: NavItem): number | null => {
    if (!item.badgeKey) return null;
    const count = badgeCounts[item.badgeKey];
    return count > 0 ? count : null;
  };

  // ── Active section tracking ───────────────────────────────
  // The list on screen: the settings list on a settings page, so its
  // accordions open on the page inside them just as the main nav's do.
  const visibleMenu = inSettings ? settingsMenuItems : filteredMenu;

  const activeSectionTitle = useMemo(() => {
    for (const item of visibleMenu) {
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
  }, [visibleMenu, pathname]);

  const [openSection, setOpenSection] = useState<string | null>(
    activeSectionTitle,
  );

  useEffect(() => {
    if (activeSectionTitle) {
      setOpenSection(activeSectionTitle);
      return;
    }
    const activeTopNoSub = visibleMenu.find(
      (m) =>
        !isDivider(m) &&
        !(m as NavItem).subItems?.length &&
        isLinkOrDescendant(pathname, (m as NavItem).link, (m as NavItem).exact),
    );
    if (activeTopNoSub) setOpenSection(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeSectionTitle, visibleMenu, pathname]);

  // Each toggleable section registers its own DOM node here so opening one
  // can scroll it into view — without this, expanding a section low in a
  // long list (or one whose newly-revealed children run past the
  // bottom edge) leaves the new content below the fold with no indication
  // it opened at all, short of the merchant manually scrolling to find it.
  const sectionRefs = useRef(new Map<string, HTMLDivElement | null>());

  const toggleSection = (title: string) => {
    setOpenSection((prev) => {
      const next = prev === title ? null : title;

      if (next) {
        // Two frames, not one: the first lets the accordion start
        // laying out, the second lets it reach a height worth
        // measuring. Scrolling against the collapsed height would
        // leave the newly revealed children below the fold.
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            const el = sectionRefs.current.get(title);
            const scroller = el?.closest("nav");
            if (!el || !scroller) return;

            // Measured from the rendered boxes rather than offsetTop,
            // which is relative to the nearest positioned ancestor and
            // not necessarily the scroller.
            const elBox = el.getBoundingClientRect();
            const navBox = scroller.getBoundingClientRect();

            const GAP = 8;
            const elTop = elBox.top - navBox.top + scroller.scrollTop;
            const elBottom = elTop + elBox.height;
            const viewTop = scroller.scrollTop;
            const viewBottom = viewTop + scroller.clientHeight;

            // Already fully visible — moving would be motion for its
            // own sake.
            if (elTop >= viewTop && elBottom <= viewBottom) return;

            // Fitting the whole section into view is often impossible:
            // a section near the bottom of the list needs more scroll
            // than the list has left, so the ideal target clamps to the
            // maximum and the nav barely moves — which reads as nothing
            // happening. Bringing its header to the top always works,
            // because scrolling *to* an element never needs to go past
            // the end, and the children then fill whatever is below.
            const maxScroll = scroller.scrollHeight - scroller.clientHeight;
            const fits = elBottom - viewTop <= scroller.clientHeight;
            const canReveal = elBottom - scroller.clientHeight <= maxScroll;

            const target =
              fits || !canReveal
                ? elTop - GAP
                : Math.min(elTop - GAP, elBottom - scroller.clientHeight + GAP);

            scroller.scrollTo({
              top: Math.max(0, Math.min(target, maxScroll)),
              behavior: "smooth",
            });
          });
        });
      } else {
        // Closing returns to the top, so the sidebar settles back on
        // Overview rather than leaving the merchant halfway down a list
        // that just got shorter.
        requestAnimationFrame(() => {
          sectionRefs.current
            .get(title)
            ?.closest("nav")
            ?.scrollTo({ top: 0, behavior: "smooth" });
        });
      }

      return next;
    });
  };

  return {
    pathname,
    filteredMenu,
    openLinks,
    getItemBadge,
    openSection,
    toggleSection,
    sectionRefs,
    // The icon rail (useNavRail): a page that asks for the room (AI
    // Assistant, Point of Sale) or the AI Assistant's panel open, unless
    // the full menu was opened for this visit. Settings always shows the
    // full list.
    rail: navRail,
    inSettings,
    settingsMenu: settingsMenuItems,
  };
}
