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
import { useQuotesTotalCount } from "@/features/quotes/hooks/use-quotes-total-count";
import { useDispatchesCount } from "@/features/inventory/dispatches/hooks/use-dispatches-count";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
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
import { usePersistedState } from "@/shared/hooks/use-persisted-state";
import { SALES_VIEW_KEY, isRailPath } from "../config/sales-view";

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
 * The sales view: what someone serving a customer needs, and nothing
 * more.
 *
 * Not a POS. Nothing here takes payment, drives a cash drawer or reads
 * a barcode — it is the ordinary admin with the nav narrowed to the
 * screens a sale runs through. Naming it POS would promise a till that
 * does not exist.
 *
 * Someone serving a customer is doing one job: take the order, record
 * the payment, look the customer up, check stock. The rest of the nav
 * is a distraction at a counter — and on a shared PC, an invitation to
 * wander into Settings mid-sale.
 *
 * Names, not permissions: the two answer different questions.
 * Permissions decide what a person MAY do and are enforced by the
 * backend on every request; this decides what is worth showing while a
 * customer is waiting. A manager in sales view keeps every right they
 * had — they are simply not being offered Marketing at the counter.
 * Switching back restores the full nav, so nothing is taken away.
 *
 * Products is deliberately absent: the variant picker inside Orders and
 * Quotes already shows price and stock at the moment an item is added
 * (see use-variant-search's suggestedUnitPrice), which is the only
 * reason to open it mid-sale.
 */
const SALES_VIEW_ITEMS = [
  "Home",
  // The screen sales view opens into (Point of sale switches it on).
  "Point of Sale",
  "Orders",
  "Quotes",
  "Invoices",
  // Payments received, lifted out of Finance.
  "Payments",
  "Customers",
];

/**
 * Rows picked by link, and what to call them once they are lifted.
 *
 * Inventory's stock screen is titled "Overview" — exactly like the
 * dashboard row. Nested under "Inventory" that reads fine, because the
 * parent supplies the context; flattened it would sit two rows from the
 * real Overview with nothing to tell them apart, so it is renamed to
 * what the parent used to say. Matched by link because the title alone
 * cannot distinguish the two.
 *
 * Just the stock level, not the rest of the section: Stock Movements,
 * Transfers and Dispatches are warehouse work, not counter work.
 */
const SALES_VIEW_LINKS: Record<string, string> = {
  "/inventory": "Inventory",
};

export function salesView(menu: MenuItem[], enabled: boolean): MenuItem[] {
  if (!enabled) return menu;

  // Returns the row to show, renamed where a lifted title would be
  // ambiguous on its own, or null to drop it.
  const keep = (item: NavItem): NavItem | null => {
    const renamed = item.link ? SALES_VIEW_LINKS[item.link] : undefined;
    if (renamed) return { ...item, title: renamed };
    return SALES_VIEW_ITEMS.includes(item.title) ? item : null;
  };

  const result: MenuItem[] = [];

  // Flattened, not nested: what is left is short enough to fit on any
  // screen without scrolling, so collapsing Orders and Quotes under a
  // "Sales" parent would only add a click between someone and the
  // screen they are heading for. The grouping exists in the full nav to
  // control length; at seven rows there is nothing to control.
  //
  // Dividers are dropped rather than carried through. The config has
  // none at the top level today, but a divider that outlived its whole
  // section would be left labelling someone else's rows, so a divider is
  // only emitted once something below it has survived.
  let pending: MenuItem | null = null;

  const push = (item: MenuItem) => {
    if (pending) {
      result.push(pending);
      pending = null;
    }
    result.push(item);
  };

  for (const item of menu) {
    if (isDivider(item)) {
      pending = item;
      continue;
    }

    // Children are lifted to the top level in the parent's place, so
    // Finance contributes Payments and disappears itself. A row with
    // a page of its own (Orders, Inventory) stays, without its children.
    if (item.subItems?.length) {
      const self = item.link ? keep({ ...item, subItems: undefined }) : null;
      if (self) push(self);
      for (const sub of item.subItems) {
        if (isDivider(sub)) continue;
        const kept = keep(sub);
        if (kept) push(kept);
      }
      continue;
    }

    const kept = keep(item);
    if (kept) push(kept);
  }

  return result;
}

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
    // Below the gap under the AI Assistant, so Home and the assistant
    // stay together at the top.
    const gap = next.findIndex(
      (item) => isDivider(item) && item.name === "assistant",
    );
    const at = gap === -1 ? indexOf("Home") + 1 : gap + 1;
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
    // product_reviews.product_id is notNull — a review cannot exist
    // without a product to attach it to.
    "Reviews",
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
    Blog: "blog",
    Invoices: "invoicing",
    "Abandoned Carts": "abandoned_carts",
  };

  const menuForCompany = useMemo(() => {
    const keep = (title: string) => {
      if (!bookingsEnabled && title === "Bookings") return false;
      if (hidesProductSide && PRODUCT_SIDE.includes(title)) return false;
      if (hidesTransfers && title === "Transfers") return false;
      // Matched by title: the row is "Payout" (it was "Payouts" under Sales).
      if (hidesPayouts && title === "Payout") return false;

      // A paid add-on most companies don't have, so it waits for the
      // answer rather than flashing up for everyone while it loads.
      if (
        title === "Deals" ||
        title === "Pipeline" ||
        title === "Follow-ups" ||
        title === "Activities"
      ) {
        return plugins?.follow_ups === true;
      }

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
  ]);

  // Remembered per browser so a counter PC stays narrowed across
  // reloads. It starts false on the server and on first paint and is
  // restored after hydration, so the markup matches.
  const [salesViewOn, setSalesViewOn] = usePersistedState(
    SALES_VIEW_KEY,
    false,
  );
  const toggleSalesView = () => setSalesViewOn(!salesViewOn);
  // Point of Sale's row: the link goes to the till, this narrows the
  // sidebar to the rail around it.
  const enterSalesView = () => setSalesViewOn(true);

  // Everything this person may open, before sales view narrows it.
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

  const filteredMenu = useMemo(
    () => salesView(companyMenu, salesViewOn),
    [companyMenu, salesViewOn],
  );

  // The links this person can open, in the main nav or Settings, whatever
  // view they're in: the guided tours list only the tours these allow.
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
    // Settings always shows the full-width list, even with sales view on:
    // the rail has no room for it, and the narrowing is about the
    // everyday nav, which settings replaces.
    salesView: salesViewOn && !inSettings,
    // The icon rail: sales view, or a page that asks for the width (the
    // AI Assistant). Outside sales view the rail keeps every row.
    rail: (salesViewOn || isRailPath(pathname)) && !inSettings,
    toggleSalesView,
    enterSalesView,
    inSettings,
    settingsMenu: settingsMenuItems,
  };
}
