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
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { useGetMySubscription } from "@/features/subscription/hooks/use-subscriptions";
import {
  describeRequiredPlan,
  type PlanName,
} from "@/features/subscription/config/plan-features.map";
import { ENTERPRISE_PLAN_NAME } from "@/features/subscription/config/plan-tier";
import { usePersistedState } from "@/shared/hooks/use-persisted-state";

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

/** The one divider the sidebar renders as a control rather than a label. */
export const MORE_DIVIDER_TITLE = "More";

/** Whether the merchant last left "More" expanded. */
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
const OCCASIONAL = [
  // Editing the storefront, not visiting it — "View store" is already in
  // the top nav, so the frequent case has its own door and this is the
  // occasional one.
  "Storefront",
  // Quick doors into the Settings pages worth reaching without going
  // through the Settings page. Occasional by definition — the reason
  // they are here and not given top-level rows.
  "Team",
  "Store Setup",
  "Developer",
];

function groupOccasional(menu: MenuItem[]): MenuItem[] {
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
function promoteBookings(menu: MenuItem[], enabled: boolean): MenuItem[] {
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

  // Bookings is a per-company entitlement on top of the plan tier, not tied
  // to the storefront theme — hide the nav entry point until it's turned on
  // for this company. This is a hide, not a plan-style "locked" state, since
  // it isn't a purchase a merchant can make from here.
  const bookingsEnabled = subscription?.bookingsEnabled === true;

  // Sections that only mean something once the company sells something.
  // Products itself is deliberately absent: it is the door, and hiding
  // it would leave no way to add the first product and so no way for
  // these to ever come back.
  const STOCK_DEPENDENT = [
    "Collections",
    "Bundles",
    "Inventory",
    // A cart is abandoned by a shopper buying products. A bookings
    // merchant has no carts to recover.
    "Abandoned Carts",
    // product_reviews.product_id is notNull — a review cannot exist
    // without a product to attach it to.
    "Reviews",
  ];

  // Not stock-dependent but bookings-incompatible: a payment link is for
  // selling something ad hoc, where a booking is paid against an
  // appointment. Hidden outright for a bookings company rather than
  // waiting on a product count.
  const BOOKINGS_INCOMPATIBLE = ["Payment Links"];

  // From /subscriptions/me, which the nav already waits on — no request
  // of its own. Undefined while that call is in flight, and treated as
  // "show" so nothing flickers away on load.
  const hasProducts = subscription?.hasProducts !== false;

  const menuForCompany = useMemo(() => {
    const keep = (title: string) => {
      if (!bookingsEnabled && title === "Bookings") return false;
      if (bookingsEnabled && BOOKINGS_INCOMPATIBLE.includes(title))
        return false;
      if (!hasProducts && STOCK_DEPENDENT.includes(title)) return false;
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bookingsEnabled, hasProducts]);

  const filteredMenu = useMemo(
    () =>
      groupOccasional(
        promoteBookings(
          flattenSingleSubMenus(
            filterMenu(menuForCompany, userPermissions, planName, subscription),
          ),
          bookingsEnabled,
        ),
      ),
    [menuForCompany, userPermissions, planName, subscription, bookingsEnabled],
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

  // Remembered across sessions: a merchant who works out of Storefront
  // or Store Setup should not have to reopen More on every visit, and
  // one who never does should not keep seeing it open.
  //
  // Starts closed on the server and on first paint regardless of what is
  // stored — usePersistedState restores after hydration — so the markup
  // matches. That means a brief collapsed frame for someone who left it
  // open; the alternative is a hydration mismatch on every page load.
  const [moreOpen, setMoreOpen] = usePersistedState(MORE_OPEN_KEY, false);
  const showMore = moreOpen || activeUnderMore;
  const toggleMore = () => setMoreOpen(!moreOpen);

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
  };
}
