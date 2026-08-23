/* eslint-disable react-hooks/set-state-in-effect */
"use client";

import { AnimatePresence, motion, Variants } from "framer-motion";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import { useAuthPermissions } from "@/lib/auth/use-permissions";
import { ChevronDown, Lock } from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/shared/ui/tooltip";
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
import { Badge } from "@/shared/ui/badge";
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
import { useNavUsageSignals } from "../hooks/use-nav-usage-signals";
import { useGetEmailSenderConfig } from "@/features/settings/email-config/hooks/use-email-sender-config";

const TOPBAR_HEIGHT = "3.5rem";

const isLinkOrDescendant = (pathname: string, link?: string, exact?: boolean) =>
  !!link &&
  (exact
    ? pathname === link
    : pathname === link || pathname.startsWith(link + "/"));

const navItemVariants: Variants = {
  hidden: { opacity: 0, x: -6 },
  visible: (i: number) => ({
    opacity: 1,
    x: 0,
    transition: { delay: i * 0.04, duration: 0.2, ease: "easeOut" as const },
  }),
};

const subItemVariants: Variants = {
  hidden: { opacity: 0, x: -4 },
  visible: (i: number) => ({
    opacity: 1,
    x: 0,
    transition: { delay: i * 0.03, duration: 0.15, ease: "easeOut" as const },
  }),
};

const ENTERPRISE_CONTACT_EMAIL = "billing@salescenta.com";

function isEnterpriseLocked(item: NavItem) {
  return (
    item.lockReason === "plan" && item.requiredPlan === ENTERPRISE_PLAN_NAME
  );
}

function lockTooltipText(item: NavItem) {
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

export default function AdminSidebar() {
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

  // Fade at the top/bottom edge only shows while there's actually more
  // content to scroll toward in that direction — same behavior a
  // scroll-shadow package gives you, done here with a scroll listener
  // instead of adding a dependency for one element.
  const navRef = useRef<HTMLElement>(null);
  const [canScrollUp, setCanScrollUp] = useState(false);
  const [canScrollDown, setCanScrollDown] = useState(false);

  const updateScrollShadows = () => {
    const el = navRef.current;
    if (!el) return;
    setCanScrollUp(el.scrollTop > 0);
    setCanScrollDown(el.scrollTop + el.clientHeight < el.scrollHeight - 1);
  };

  useEffect(() => {
    // Runs after layout settles (accordion open/close animates height),
    // not just on menu identity change — expanding/collapsing a section
    // changes scrollHeight without filteredMenu itself changing.
    const raf = requestAnimationFrame(updateScrollShadows);
    return () => cancelAnimationFrame(raf);
  }, [filteredMenu, openSection]);

  return (
    <aside
      className="md:fixed hidden left-0 z-40 bg-white border-r p-2 md:flex flex-col overflow-hidden w-[255px]"
      style={{
        top: TOPBAR_HEIGHT,
        height: `calc(100dvh - ${TOPBAR_HEIGHT})`,
        WebkitOverflowScrolling: "touch",
        overscrollBehavior: "contain",
      }}
    >
      <nav
        ref={navRef}
        onScroll={updateScrollShadows}
        className="flex-1 min-h-0 mt-2 space-y-1 overflow-y-auto no-scrollbar pb-8"
        style={{
          // Fades the edge toward transparent only while there's actually
          // more content to scroll toward in that direction — mirrors
          // what a scroll-shadow package does, without needing one.
          maskImage: `linear-gradient(to bottom, ${
            canScrollUp ? "transparent 0, black 24px" : "black 0"
          }, ${
            canScrollDown ? "black calc(100% - 24px), transparent 100%" : "black 100%"
          })`,
          WebkitMaskImage: `linear-gradient(to bottom, ${
            canScrollUp ? "transparent 0, black 24px" : "black 0"
          }, ${
            canScrollDown ? "black calc(100% - 24px), transparent 100%" : "black 100%"
          })`,
        }}
      >
        {filteredMenu.map((item, index) => {
          if (isDivider(item)) {
            return (
              <motion.div
                key={item.name ?? item.title}
                custom={index}
                initial="hidden"
                animate="visible"
                variants={navItemVariants}
                className="px-2 pt-4 pb-1 text-[10px] uppercase tracking-wide text-muted-foreground"
              >
                {item.name ?? item.title}
              </motion.div>
            );
          }

          const hasSub = Boolean(item.subItems?.length);
          const isSectionOpen = hasSub && openSection === item.title;
          const isActiveTopLevel =
            !hasSub && isLinkOrDescendant(pathname, item.link, item.exact);
          const isActiveParent =
            hasSub &&
            (item.subItems ?? []).some(
              (s) =>
                !isDivider(s) &&
                isLinkOrDescendant(
                  pathname,
                  (s as NavItem).link,
                  (s as NavItem).exact,
                ),
            );

          // Group parents no longer show a combined count — a single
          // number on "Sales" merged orders and quotes into something
          // that pointed at nothing in particular. The per-item badges
          // inside the section already say which is which.
          const topBadge = hasSub ? null : getItemBadge(item);

          const isPermissionLocked = item.lockReason === "permission";
          const isPlanLocked = item.locked && !isPermissionLocked;

          // A module group synthesized under "More" (Sales tools, Payments,
          // Catalog, ...) reads as a plain static section header — same
          // text weight/color as a real nav item, no icon, no hover fill,
          // a thin rule underneath — rather than a full interactive nav
          // row, since it isn't really "a section" the way Sales or
          // Products is; it's just where these items happen to live while
          // unused/locked.
          const topLevelClassName = item.isMoreGroup
            ? "flex items-center justify-between px-2 py-2 cursor-pointer border-b"
            : `flex items-center gap-2 px-2 py-[8px] rounded transition-colors ${
                item.locked
                  ? `text-muted-foreground/60 font-semibold ${isPermissionLocked ? "cursor-not-allowed" : "cursor-pointer"}`
                  : `cursor-pointer ${
                      isActiveTopLevel || isActiveParent
                        ? "text-primary font-extrabold"
                        : "hover:bg-muted font-semibold text-gray-500"
                    }`
              }`;

          const TopLevelContent = item.isMoreGroup ? (
            <div className={topLevelClassName}>
              <span className="text-[14px] font-semibold text-gray-500">
                {item.title}
              </span>
              <ChevronDown
                size={14}
                className={`text-muted-foreground/50 transition-transform ${
                  isSectionOpen ? "rotate-180" : ""
                }`}
              />
            </div>
          ) : (
            <div className={topLevelClassName}>
              {item.icon}
              <span className="flex items-center justify-between w-full text-[14px]">
                <span className="flex items-center gap-2">
                  {item.title}
                  {topBadge && !item.locked ? (
                    <Badge className="h-5 px-2 text-xs">{topBadge}</Badge>
                  ) : null}
                </span>
                {isPlanLocked ? (
                  <Lock size={12} className="text-muted-foreground/50" />
                ) : hasSub ? (
                  <ChevronDown
                    size={14}
                    className={`text-muted-foreground/50 transition-transform ${
                      isSectionOpen ? "rotate-180" : ""
                    }`}
                  />
                ) : null}
              </span>
            </div>
          );

          return (
            <motion.div
              key={`${item.title}-${index}`}
              ref={
                hasSub
                  ? (el: HTMLDivElement | null) => {
                      sectionRefs.current.set(item.title, el);
                    }
                  : undefined
              }
              custom={index}
              initial="hidden"
              animate="visible"
              variants={navItemVariants}
            >
              {isPermissionLocked ? (
                <div className="block">{TopLevelContent}</div>
              ) : isPlanLocked && isEnterpriseLocked(item) ? (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <a
                      href={`mailto:${ENTERPRISE_CONTACT_EMAIL}`}
                      className="block"
                    >
                      {TopLevelContent}
                    </a>
                  </TooltipTrigger>
                  <TooltipContent side="right">
                    {lockTooltipText(item)}
                  </TooltipContent>
                </Tooltip>
              ) : isPlanLocked ? (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Link
                      href={`/billing/plans${item.requiredPlan ? `?required=${item.requiredPlan}` : ""}`}
                      className="block"
                    >
                      {TopLevelContent}
                    </Link>
                  </TooltipTrigger>
                  <TooltipContent side="right">
                    {lockTooltipText(item)}
                  </TooltipContent>
                </Tooltip>
              ) : hasSub ? (
                <button
                  type="button"
                  onClick={() => toggleSection(item.title)}
                  className="block w-full text-left"
                >
                  {TopLevelContent}
                </button>
              ) : item.link ? (
                <Link href={item.link} className="block">
                  {TopLevelContent}
                </Link>
              ) : (
                <div>{TopLevelContent}</div>
              )}

              <AnimatePresence initial={false}>
                {hasSub && isSectionOpen && (
                  <motion.div
                    key={`${item.title}-sub`}
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.22, ease: "easeInOut" }}
                    style={{ overflow: "hidden" }}
                  >
                    <div className="relative ml-[18px] mt-1 mb-1">
                      <div className="absolute left-0 w-px top-1 bottom-1 bg-border" />
                      <ul className="space-y-0.5">
                        {item.subItems!.map((sub, subIndex) => {
                          if (isDivider(sub)) {
                            return (
                              <li
                                key={sub.name ?? sub.title}
                                className="pl-4 py-4 text-[10px] uppercase tracking-wide text-muted-foreground"
                              >
                                {sub.name ?? sub.title}
                              </li>
                            );
                          }
                          const isActiveSub = isLinkOrDescendant(
                            pathname,
                            sub.link,
                            sub.exact,
                          );
                          const subBadge = getItemBadge(sub);
                          return (
                            <motion.li
                              key={sub.link ?? sub.title}
                              custom={subIndex}
                              initial="hidden"
                              animate="visible"
                              variants={subItemVariants}
                              className="pl-3"
                            >
                              {sub.lockReason === "permission" ? (
                                <div className="flex items-center justify-between px-3 py-2 text-sm font-medium rounded cursor-not-allowed text-muted-foreground/60">
                                  <span>{sub.title}</span>
                                </div>
                              ) : sub.locked && isEnterpriseLocked(sub as NavItem) ? (
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <a
                                      href={`mailto:${ENTERPRISE_CONTACT_EMAIL}`}
                                      className="flex items-center justify-between px-3 py-2 text-sm font-medium transition-colors rounded hover:bg-muted/50 text-muted-foreground/60"
                                    >
                                      <span>{sub.title}</span>
                                      <Lock
                                        size={11}
                                        className="text-muted-foreground/40"
                                      />
                                    </a>
                                  </TooltipTrigger>
                                  <TooltipContent side="right">
                                    {lockTooltipText(sub as NavItem)}
                                  </TooltipContent>
                                </Tooltip>
                              ) : sub.locked ? (
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <Link
                                      href={`/billing/plans${sub.requiredPlan ? `?required=${sub.requiredPlan}` : ""}`}
                                      className="flex items-center justify-between px-3 py-2 text-sm font-medium transition-colors rounded hover:bg-muted/50 text-muted-foreground/60"
                                    >
                                      <span>{sub.title}</span>
                                      <Lock
                                        size={11}
                                        className="text-muted-foreground/40"
                                      />
                                    </Link>
                                  </TooltipTrigger>
                                  <TooltipContent side="right">
                                    {lockTooltipText(sub as NavItem)}
                                  </TooltipContent>
                                </Tooltip>
                              ) : (
                                <Link
                                  href={sub.link!}
                                  className={`flex items-center justify-between px-3 py-2 text-sm rounded transition-colors ${
                                    isActiveSub
                                      ? "text-primary font-bold bg-primary/5"
                                      : "hover:bg-muted text-black/70 font-medium"
                                  }`}
                                >
                                  <span className="flex items-center gap-2">
                                    {sub.title}
                                    {subBadge ? (
                                      <Badge className="h-5 px-2 text-xs">
                                        {subBadge}
                                      </Badge>
                                    ) : null}
                                  </span>
                                </Link>
                              )}
                            </motion.li>
                          );
                        })}
                      </ul>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          );
        })}
      </nav>
    </aside>
  );
}
