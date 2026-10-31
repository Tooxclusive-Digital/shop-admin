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
import { SALES_VIEW_KEY } from "../config/sales-view";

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
export const LAST_PAGE_OUTSIDE_SETTINGS_KEY = "admin:last-page-outside-settings";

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

/** The one divider the sidebar renders as a control rather than a label. */
export const MORE_DIVIDER_TITLE = "More";

/** Whether "More" is expanded, for this tab's session only. */
const MORE_OPEN_KEY = "admin-nav:more-open";

/**
 * Nests the configuration sections under a single collapsed "More".
 *
 * What is left here is the setup half of the admin: how the storefront
 * looks, where you ship and take payment, what is connected to the API.
 * A merchant configures these when something changes and otherwise
 * never opens them, so top-level rows spent on them push the screens
 * that are actually worked in further down the list.
 *
 * Everything that produces or reports on the day's work stays above —
 * Marketing drives sales, Content feeds the storefront, Reports and
 * Analytics are how a merchant checks on both.
 *
 * Whole sections move, not individual items — which is the difference
 * between this and the "More tools" group that was removed earlier.
 * That one pulled Bundles out from under Products and left it living in
 * two places depending on usage; here Storefront stays Storefront, one
 * level deeper. Nothing changes parent, so anything a merchant has
 * already learned the location of is still where they left it.
 */
// Membership only — this list decides WHICH sections move under More,
// not the order they render in once there. That order follows
// admin-nav.config.tsx's own array order, same as the rest of the nav.
const OCCASIONAL = [
  // A marketing-send credit balance, topped up occasionally and mostly
  // left alone between sends — not a screen worked in daily the way
  // Discounts/Loyalty/Campaigns (its old Marketing siblings) are.
  "Credits",
  // Account-wide file storage — real, but reached far less than
  // Orders/Products, so it does not deserve a permanent top-level row
  // beside them.
  "Files",
  // Editing the storefront, not visiting it — "View store" is already in
  // the top nav, so the frequent case has its own door and this is the
  // occasional one. (Store Setup, Team and Developer used to be listed
  // here too; they are in the settings sidebar now.)
  "Storefront",
];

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
  "Overview",
  // The screen sales view now opens straight into — see
  // toggleSalesView below. Kept in the allowlist (not just the
  // redirect target) so it still shows as a real row once someone is
  // in sales view and navigates elsewhere.
  "POS",
  "Orders",
  "Quotes",
  "Invoices",
  "Payments Received",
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

/** Title of the row that only ever makes sense inside sales view — the
 * config lists it under Sales alongside Orders/Quotes because that's
 * where a merchant would look for it, but it isn't a screen someone
 * navigates to outside the till flow the way those are. Stripped from
 * the ordinary (sales view off) menu below rather than left to render
 * as a dead-end row, and kept in SALES_VIEW_ITEMS so it still shows up
 * once sales view is actually on. */
const POS_TITLE = "POS";

function stripPOS(menu: MenuItem[]): MenuItem[] {
  return menu.map((item) => {
    if (isDivider(item) || !item.subItems?.length) return item;
    return {
      ...item,
      subItems: item.subItems.filter(
        (sub) => isDivider(sub) || sub.title !== POS_TITLE,
      ),
    };
  });
}

export function salesView(menu: MenuItem[], enabled: boolean): MenuItem[] {
  if (!enabled) return stripPOS(menu);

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
  // none at the top level today — groupOccasional adds the only one, and
  // it runs after this — but a divider that outlived its whole section
  // would be left labelling someone else's rows, so a divider is only
  // emitted once something below it has survived.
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
    // Sales contributes Orders, Quotes, Invoices and Payments Received
    // as four rows and disappears itself.
    if (item.subItems?.length) {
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

export function groupOccasional(menu: MenuItem[]): MenuItem[] {
  const moved: MenuItem[] = [];
  const rest: MenuItem[] = [];

  for (const item of menu) {
    if (!isDivider(item) && OCCASIONAL.includes(item.title)) {
      moved.push(item);
    } else {
      rest.push(item);
    }
  }

  if (moved.length < 2) return menu;

  // Dividers that introduced only moved sections have nothing left to
  // label, so they go with them.
  const cleaned = rest.filter((item, i) => {
    if (!isDivider(item)) return true;
    const next = rest[i + 1];
    return !!next && !isDivider(next);
  });

  return [
    ...cleaned,
    { type: "divider" as const, title: MORE_DIVIDER_TITLE },
    ...moved,
  ];
}

/**
 * Lifts Services and Schedule out of the Bookings group and puts them
 * above Products, for a company entitled to bookings.
 *
 * Flattened rather than promoted as a collapsed parent: for a bookings
 * business the schedule is the screen they open every morning, and
 * making the primary task a click inside a group is backwards. The
 * config keeps its nested shape — this is a render-time reshape, so
 * other consumers of the menu are unaffected.
 *
 * Driven by the entitlement rather than by having services yet: burying
 * the section until a service exists hides the screen needed to create
 * one.
 */
export function promoteBookings(
  menu: MenuItem[],
  enabled: boolean,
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

  // After Products, not before: a merchant doing both sells first and
  // books second, and a services-only merchant has no Products row for
  // this to sit under anyway.
  const productsIndex = next.findIndex(
    (item) => !isDivider(item) && item.title === "Products",
  );
  const at = productsIndex === -1 ? 0 : productsIndex + 1;

  next.splice(at, 0, ...bookings.subItems);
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
    "Blog posts": "blog",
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
  // reloads. Like More, it starts false on the server and on first
  // paint and is restored after hydration, so the markup matches.
  const [salesViewOn, setSalesViewOn] = usePersistedState(
    SALES_VIEW_KEY,
    false,
  );
  const toggleSalesView = () => setSalesViewOn(!salesViewOn);

  const filteredMenu = useMemo(
    () =>
      // Narrowing runs before grouping, not after: in sales view every
      // "More" section is gone, and running groupOccasional first would
      // leave a "More" divider introducing nothing.
      groupOccasional(
        salesView(
          promoteBookings(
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
          ),
          salesViewOn,
        ),
      ),
    [
      menuForCompany,
      userPermissions,
      planName,
      nav,
      bookingsEnabled,
      salesViewOn,
    ],
  );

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

  // Everything below the "More" divider, which the sidebar keeps
  // collapsed until asked. Derived rather than stored so it tracks the
  // menu: what lands under More changes with plan and entitlements.
  const moreTitles = useMemo(() => {
    const at = filteredMenu.findIndex(
      (item) => isDivider(item) && item.title === MORE_DIVIDER_TITLE,
    );
    if (at === -1) return [] as string[];
    return filteredMenu
      .slice(at + 1)
      .filter((item): item is NavItem => !isDivider(item))
      .map((item) => item.title);
  }, [filteredMenu]);

  // Open when the current page lives under More — collapsing it would
  // hide the row for the page the merchant is looking at, leaving the
  // nav with nothing marked active.
  const activeUnderMore = useMemo(
    () =>
      moreTitles.some((title) => {
        const item = filteredMenu.find(
          (m): m is NavItem => !isDivider(m) && m.title === title,
        );
        if (!item) return false;
        if (isLinkOrDescendant(pathname, item.link, item.exact)) return true;
        return (item.subItems ?? []).some(
          (s) => !isDivider(s) && isLinkOrDescendant(pathname, s.link, s.exact),
        );
      }),
    [moreTitles, filteredMenu, pathname],
  );

  // Remembered for the tab's session only: it stays open across pages and
  // reloads while the merchant is working, and a new tab or browser
  // session starts with it closed.
  //
  // Starts closed on the server and on first paint regardless of what is
  // stored — usePersistedState restores after hydration — so the markup
  // matches. That means a brief collapsed frame for someone who left it
  // open; the alternative is a hydration mismatch on every page load.
  const [moreOpen, setMoreOpen] = usePersistedState(MORE_OPEN_KEY, false, {
    storage: "session",
  });
  // A page under More opens it, but a click still wins: "Less" closes it
  // on this page (until the merchant moves on), rather than doing nothing
  // because the page holds it open.
  const [collapsedOn, setCollapsedOn] = useState<string | null>(null);
  const collapsedHere = collapsedOn === pathname;
  const showMore = activeUnderMore ? !collapsedHere : moreOpen;
  const toggleMore = () => {
    if (activeUnderMore) {
      setCollapsedOn(collapsedHere ? null : pathname);
      setMoreOpen(collapsedHere);
      return;
    }
    setMoreOpen(!moreOpen);
  };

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
    getItemBadge,
    openSection,
    toggleSection,
    sectionRefs,
    showMore,
    toggleMore,
    // Settings always shows the full-width list, even with sales view on:
    // the rail has no room for it, and the narrowing is about the
    // everyday nav, which settings replaces.
    salesView: salesViewOn && !inSettings,
    toggleSalesView,
    inSettings,
    settingsMenu: settingsMenuItems,
  };
}
