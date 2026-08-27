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
import {
  PiCompass,
  PiShoppingCart,
  PiWallet,
  PiShoppingBag,
  PiEnvelopeSimple,
  PiNewspaper,
} from "react-icons/pi";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useOrdersTotalCount } from "@/features/orders/hooks/use-orders-total-count";
import { useQuotesTotalCount } from "@/features/quotes/hooks/use-quotes-total-count";
import { useQuoteCountsForTabs } from "@/features/quotes/hooks/use-quotes-count";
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
import { useReviewCounts } from "@/features/products/reviews/hooks/use-reviews";
import { useInvoiceCountsForTabs } from "@/features/billing/invoices/hooks/use-invoice-counts";
import { useBlogPostCountsForTabs } from "@/features/content/blog/hooks/use-blog-post-count";
import { useNavUsageSignals } from "./use-nav-usage-signals";
import { useGetEmailSenderConfig } from "@/features/settings/email-config/hooks/use-email-sender-config";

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

// Titles of the 12 sections eligible for demotion into "More tools" once
// the plan-tier collapse (see the file header note in admin-nav.config.tsx)
// made everything ship to Starter on day one — without this, a solo
// merchant's sidebar shows every section immediately, before they've ever
// touched most of them. Matched by title within their home group (a couple
// of titles are reused elsewhere in the menu, e.g. "Overview" under
// Inventory, so this always operates on subItems of a specific parent,
// never a bare title search across the whole tree).
const DEMOTABLE_TITLES = new Set([
  "Bundles",
  "Reviews",
  "Barcodes",
  "Abandoned Carts",
  "Invoices",
  "Payment Links",
  "Discounts",
  "Loyalty",
  "Campaigns",
  "Credits",
  "Blog posts",
  "Quotes",
  "Email Configuration",
]);

const MORE_DIVIDER_NAME = "more";
const ENTERPRISE_MODULE = "Enterprise";

// Renames a demoted item's home parent to the label it should carry under
// "More" — mainly so "Products" (Bundles/Reviews/Barcodes' real parent)
// doesn't collide with the actual top-level "Products" section, which
// already exists elsewhere in the main list with different contents.
const MODULE_LABEL_OVERRIDES: Record<string, string> = {
  Sales: "Sales tools",
  Finance: "Payments",
  Products: "Catalog",
  Marketing: "Marketing tools",
  Content: "Content tools",
};

// One item tagged with the module (its original parent group's title,
// renamed via MODULE_LABEL_OVERRIDES where needed) it was pulled out of,
// so items land back under their own small group instead of one long
// undifferentiated dropdown.
type DemotedItem = { item: NavItem; module: string };

const MODULE_ICONS: Record<string, React.ReactNode> = {
  "Sales tools": <PiShoppingCart size={18} />,
  Payments: <PiWallet size={18} />,
  Catalog: <PiShoppingBag size={18} />,
  "Marketing tools": <PiEnvelopeSimple size={18} />,
  "Content tools": <PiNewspaper size={18} />,
  [ENTERPRISE_MODULE]: <PiCompass size={18} />,
};

// "More" is a plain section label — like "Sales Channels" above it — not
// a single collapsed dropdown. Under it sit several small, independently
// expandable module groups (Sales tools, Payments, Catalog, Marketing
// tools, Content tools, Enterprise), each created only if it actually has
// demoted items,
// so opening one doesn't also unfold a wall of unrelated tools. Their
// labels deliberately differ from the real top-level sections (Sales,
// Finance, Products, Marketing, Content) they're pulled from — see
// MODULE_LABEL_OVERRIDES — so there's never a same-named group with
// different contents sitting elsewhere in the nav. Appended at the very
// end, after "Sales Channels"/Website — last, since it's the part of the
// nav a merchant needs least often.
function mergeIntoMoreGroups(
  menu: MenuItem[],
  demoted: DemotedItem[],
): MenuItem[] {
  if (demoted.length === 0) return menu;

  let next = menu;

  let dividerIndex = next.findIndex(
    (item) => isDivider(item) && item.name === MORE_DIVIDER_NAME,
  );
  if (dividerIndex === -1) {
    next = [
      ...next,
      { type: "divider", title: "More", name: MORE_DIVIDER_NAME },
    ];
    dividerIndex = next.length - 1;
  }

  const byModule = new Map<string, NavItem[]>();
  for (const { item, module: moduleName } of demoted) {
    const bucket = byModule.get(moduleName);
    if (bucket) bucket.push(item);
    else byModule.set(moduleName, [item]);
  }

  // Enterprise sorts last — it's the one group that isn't "haven't tried
  // this yet" but "needs a plan you can't self-serve into", so it reads
  // as a distinct tail rather than mixed in with the rest.
  const moduleNames = [...byModule.keys()].filter(
    (m) => m !== ENTERPRISE_MODULE,
  );
  if (byModule.has(ENTERPRISE_MODULE)) moduleNames.push(ENTERPRISE_MODULE);

  for (const moduleName of moduleNames) {
    const items = byModule.get(moduleName)!;
    // Only search items after the More divider — the renamed labels
    // above already avoid colliding with real top-level sections, but
    // scoping the lookup is a second, independent guard against ever
    // merging into the wrong (non-More) group.
    const existingIndex = next
      .slice(dividerIndex + 1)
      .findIndex((item) => !isDivider(item) && item.title === moduleName);
    const absoluteIndex =
      existingIndex === -1 ? -1 : dividerIndex + 1 + existingIndex;

    if (absoluteIndex !== -1) {
      const existing = next[absoluteIndex] as NavItem;
      const updated = [...next];
      updated[absoluteIndex] = {
        ...existing,
        subItems: [...(existing.subItems ?? []), ...items],
      };
      next = updated;
      continue;
    }

    next = [
      ...next,
      {
        title: moduleName,
        icon: MODULE_ICONS[moduleName],
        subItems: items,
        isMoreGroup: true,
      },
    ];
  }

  return next;
}

// Usage-based progressive disclosure: each of the 12 items above stays in
// its home group once the merchant has actually used it (usedTitles has
// it), otherwise it's pulled into the shared collapsed "More" group so a
// solo Starter merchant's sidebar starts lean. Runs before filterMenu —
// the moved items keep their own permissions/planFeature so filterMenu's
// permission-locking still applies normally to them inside the new group;
// only the Enterprise plan-lock treatment doesn't apply here, since none
// of these 12 items carry an Enterprise planFeature.
function demoteUnusedTools(
  menu: MenuItem[],
  usedTitles: ReadonlySet<string>,
): MenuItem[] {
  const demoted: DemotedItem[] = [];

  const withoutDemoted = menu.map((item): MenuItem => {
    if (isDivider(item) || !item.subItems) return item;

    const keep: MenuItem[] = [];
    for (const sub of item.subItems) {
      if (
        !isDivider(sub) &&
        DEMOTABLE_TITLES.has(sub.title) &&
        !usedTitles.has(sub.title)
      ) {
        demoted.push({
          item: sub as NavItem,
          module: MODULE_LABEL_OVERRIDES[item.title] ?? item.title,
        });
      } else {
        keep.push(sub);
      }
    }

    if (keep.length === item.subItems.length) return item;
    return { ...item, subItems: keep };
  });

  return mergeIntoMoreGroups(withoutDemoted, demoted);
}

// Runs AFTER filterMenu, since it needs the locked/lockReason/requiredPlan
// filterMenu computes — unlike demoteUnusedTools (a pre-filter usage
// signal), "is this actually locked for this viewer" only exists post-
// filter. Enterprise-only items live in their natural home in config
// (Transfers/Dispatches under Inventory, Reports at the top level) so a
// merchant who actually has access sees them as normal tools right there;
// only a viewer they're genuinely locked for gets them folded into the
// same collapsed "More" group as any not-yet-used tools, instead of a
// lock icon sitting inline in an otherwise-unlocked section — or, for a
// top-level item like Reports, sitting locked in the main list itself.
function demoteLockedEnterpriseTools(menu: MenuItem[]): MenuItem[] {
  const demoted: DemotedItem[] = [];

  const withoutDemoted = menu.reduce<MenuItem[]>((acc, item) => {
    if (isDivider(item)) {
      acc.push(item);
      return acc;
    }

    // Top-level item, no subItems: demote it wholesale rather than
    // recursing into children that don't exist.
    if (!item.subItems) {
      if (isEnterpriseLocked(item)) {
        demoted.push({ item, module: ENTERPRISE_MODULE });
      } else {
        acc.push(item);
      }
      return acc;
    }

    const keep: MenuItem[] = [];
    for (const sub of item.subItems) {
      if (!isDivider(sub) && isEnterpriseLocked(sub as NavItem)) {
        demoted.push({ item: sub as NavItem, module: ENTERPRISE_MODULE });
      } else {
        keep.push(sub);
      }
    }

    acc.push(
      keep.length === item.subItems.length ? item : { ...item, subItems: keep },
    );
    return acc;
  }, []);

  return mergeIntoMoreGroups(withoutDemoted, demoted);
}

/**
 * Single source of truth for "what does the nav actually contain right
 * now" — badge counts, plan/permission locking, usage-based demotion into
 * "More", and the accordion open/close state. Shared by AdminSidebar
 * (desktop) and MobileMoreNav (mobile "More" sheet) so the two can never
 * visually or behaviorally diverge again — previously MobileMoreNav had
 * its own, much simpler computation and was missing the Bookings
 * visibility gate entirely.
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

  // ── Usage-based progressive disclosure ──────────────────────
  // 12 sections that a solo Starter merchant would otherwise see on day
  // one now that every plan tier ships the same feature set (see the file
  // header note in admin-nav.config.tsx). Each stays in its home group
  // once actually used (count > 0); until then it's demoted into the
  // "More tools" collapsed group — see demoteUnusedTools above.
  //
  // Reviews/Invoices/Blog/Quotes already have dedicated count hooks used
  // elsewhere (tab counts, badges) — reused as-is rather than duplicated.
  // Everything else that had no existing signal is covered by one
  // consolidated backend call (useNavUsageSignals) instead of one request
  // per section.
  const { all: reviewsCount = 0 } = useReviewCounts(
    { storeId: activeStoreId ?? undefined },
    session,
  );
  const { all: invoicesCount = 0 } = useInvoiceCountsForTabs(
    session,
    axios,
    activeStoreId,
  );
  const { all: blogPostsCount = 0 } = useBlogPostCountsForTabs(session, axios, {
    storeId: activeStoreId ?? undefined,
  });
  const usageSignals = useNavUsageSignals(session, axios, activeStoreId);
  const { data: emailSenderConfig } = useGetEmailSenderConfig(
    session,
    axios,
    activeStoreId,
  );
  // Distinct from quotesCount above (that one deliberately only counts
  // "new"/actionable quotes for the sidebar badge — a merchant whose
  // quotes are all converted or closed would wrongly read as "never used
  // Quotes" if that badge count doubled as the usage signal). This one
  // counts every non-archived status, matching the "ever used" question.
  const { all: allQuotesCount = 0 } = useQuoteCountsForTabs(
    session,
    axios,
    activeStoreId,
  );

  const usedToolTitles = useMemo(() => {
    const used = new Set<string>();
    if (usageSignals.bundles) used.add("Bundles");
    if (reviewsCount > 0) used.add("Reviews");
    if (usageSignals.barcodes) used.add("Barcodes");
    if (usageSignals.abandonedCarts) used.add("Abandoned Carts");
    if (invoicesCount > 0) used.add("Invoices");
    if (usageSignals.paymentLinks) used.add("Payment Links");
    if (usageSignals.discounts) used.add("Discounts");
    if (usageSignals.loyalty) used.add("Loyalty");
    if (usageSignals.campaigns) used.add("Campaigns");
    if (usageSignals.credits) used.add("Credits");
    if (blogPostsCount > 0) used.add("Blog posts");
    if (allQuotesCount > 0) used.add("Quotes");
    if (emailSenderConfig) used.add("Email Configuration");
    return used;
  }, [
    usageSignals,
    reviewsCount,
    invoicesCount,
    blogPostsCount,
    allQuotesCount,
    emailSenderConfig,
  ]);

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

  const menuWithUsageDisclosure = useMemo(
    () => demoteUnusedTools(menuForCompany as MenuItem[], usedToolTitles),
    [menuForCompany, usedToolTitles],
  );

  const filteredMenu = useMemo(
    () =>
      promoteBookingsIfInUse(
        flattenSingleSubMenus(
          demoteLockedEnterpriseTools(
            filterMenu(
              menuWithUsageDisclosure,
              userPermissions,
              planName,
              subscription,
            ),
          ),
        ),
        hasServices,
      ),
    [
      menuWithUsageDisclosure,
      userPermissions,
      planName,
      subscription,
      hasServices,
    ],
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
