import type { ReactNode } from "react";
import {
  PiSquaresFour,
  PiShoppingCart,
  PiReceipt,
  PiWallet,
  PiCreditCard,
  PiTrendDown,
  PiShoppingBag,
  PiTag,
  PiStack,
  PiStar,
  PiUsers,
  PiWarehouse,
  PiArrowsClockwise,
  PiTruck,
  PiChartBar,
  PiFileArrowDown,
  PiTicket,
  PiGift,
  PiEnvelopeSimple,
  PiCoins,
  PiFolderSimple,
  PiNewspaper,
  PiGlobe,
  PiCalendarCheck,
  PiGearSix,
} from "react-icons/pi";
import { hasPermission } from "@/lib/auth/has-permission";
import {
  PlanFeatureKey,
  FEATURE_MIN_PLAN,
  planHasFeature,
  isSubscriptionUsable,
} from "@/features/subscription/config/plan-features.map";

/** -----------------------------
 * Types
 * ------------------------------*/
export type Permission = string;
export type BadgeKey = "ordersCount" | "quotesCount" | "dispatchesCount";

export type NavItem = {
  title: string;
  link?: string;
  icon?: ReactNode;
  permissions?: readonly Permission[];
  planFeature?: PlanFeatureKey;
  subItems?: readonly MenuItem[];
  badgeKey?: BadgeKey;
  locked?: boolean;
  requiredPlan?: string;
  lockReason?: "plan" | "suspended" | "permission";
  exact?: boolean;
  /** A module group synthesized under "More" (Follow-ups, Payments, etc.)
   * rather than a real top-level nav section — rendered as a plain static
   * header + chevron, not a full interactive nav row. */
  isMoreGroup?: boolean;
};

type DividerItem = {
  type: "divider";
  title: string;
  name?: string;
};

export type MenuItem = NavItem | DividerItem;

/** -----------------------------
 * Type guards
 * ------------------------------*/
export const isDivider = (i: MenuItem): i is DividerItem =>
  "type" in i && (i as DividerItem).type === "divider";

/** -----------------------------
 * Filtering by permissions + plan
 * ------------------------------*/
export function filterMenu(
  menu: readonly MenuItem[],
  userPermissions: readonly string[],
  userPlanName?: string,
  subscription?: { status: string; currentPeriodEnd: string | null } | null,
): MenuItem[] {
  const subscriptionUsable = isSubscriptionUsable(subscription);

  const filtered = menu
    .map<MenuItem | null>((item) => {
      if (isDivider(item)) return item;

      // Missing permission: keep the item visible but disabled — no lock
      // icon, no tooltip, just non-interactive. Distinct from plan-gated
      // items, which stay clickable-to-upgrade with an explanatory tooltip.
      if (!hasPermission(userPermissions, item.permissions)) {
        return {
          ...item,
          locked: true,
          lockReason: "permission",
          subItems: undefined,
        };
      }

      if (item.planFeature) {
        const planOk = userPlanName
          ? planHasFeature(userPlanName, item.planFeature)
          : false;

        if (!subscriptionUsable) {
          return {
            ...item,
            locked: true,
            requiredPlan: FEATURE_MIN_PLAN[item.planFeature],
            lockReason: "suspended",
          };
        }

        if (!planOk) {
          return {
            ...item,
            locked: true,
            requiredPlan: FEATURE_MIN_PLAN[item.planFeature],
            lockReason: "plan",
          };
        }
      }

      const visibleSubs = item.subItems
        ? filterMenu(item.subItems, userPermissions, userPlanName, subscription)
        : undefined;

      if (!item.link) {
        const nonDividerSubs = (visibleSubs ?? []).filter(
          (s) => !isDivider(s),
        ) as NavItem[];

        // A parent with no link of its own is just a group header. If it
        // has no children left at all, drop it entirely (nothing to show).
        // If every remaining child is permission-disabled, keep the parent
        // visible but disabled too, matching its children's state — rather
        // than hiding it (which would look like the section vanished) or
        // showing it as a normal clickable group (which it isn't anymore).
        if (nonDividerSubs.length === 0) return null;

        const allChildrenPermissionLocked = nonDividerSubs.every(
          (s) => s.lockReason === "permission",
        );

        if (allChildrenPermissionLocked) {
          return {
            ...item,
            locked: true,
            lockReason: "permission",
            subItems: visibleSubs,
          };
        }
      }

      return { ...item, subItems: visibleSubs };
    })
    .filter((x): x is MenuItem => x !== null);

  // ── Remove orphaned dividers ──────────────────────────────
  const cleaned: MenuItem[] = [];
  for (let i = 0; i < filtered.length; i++) {
    const item = filtered[i];
    if (isDivider(item)) {
      let hasItemAfter = false;
      for (let j = i + 1; j < filtered.length; j++) {
        if (isDivider(filtered[j])) break;
        hasItemAfter = true;
        break;
      }
      if (hasItemAfter) cleaned.push(item);
    } else {
      cleaned.push(item);
    }
  }
  if (cleaned.length > 0 && isDivider(cleaned[cleaned.length - 1])) {
    cleaned.pop();
  }

  return cleaned;
}

/** Flatten single-child submenus into direct nav items */
export function flattenSingleSubMenus(menu: MenuItem[]): MenuItem[] {
  return menu.map((item) => {
    if (isDivider(item)) return item;
    // A "More" module group (Follow-ups, Payments, Catalog, ...) always
    // renders as its own header even with one item — collapsing it would
    // both look inconsistent with the other More groups and silently
    // strip its isMoreGroup styling, since the flattened result inherits
    // the child's fields, not the parent's.
    if (item.isMoreGroup) return item;
    const subs = item.subItems;
    if (subs && subs.length === 1 && !isDivider(subs[0])) {
      const onlyChild = subs[0] as NavItem;
      return {
        ...onlyChild,
        icon: item.icon ?? onlyChild.icon,
        subItems: undefined,
      };
    }
    return item;
  });
}

/** -----------------------------
 * Commerce Admin Menu
 * ------------------------------*/
export const main: readonly MenuItem[] = [
  // ── Core ──────────────────────────────────────────────────
  {
    title: "Overview",
    icon: <PiSquaresFour size={18} />,
    link: "/dashboard",
  },
  {
    title: "Sales",
    icon: <PiShoppingCart size={18} />,
    link: "/sales/orders",
    subItems: [
      {
        title: "Orders",
        link: "/sales/orders",
        icon: <PiShoppingCart size={18} />,
        permissions: ["orders.read"],
        badgeKey: "ordersCount",
        planFeature: "orders",
      },
      {
        title: "Quotes",
        link: "/sales/rfqs",
        icon: <PiReceipt size={18} />,
        permissions: ["quotes.read"],
        badgeKey: "quotesCount",
      },
      {
        title: "Abandoned Carts",
        link: "/sales/abandoned-carts",
        icon: <PiShoppingCart size={18} />,
        permissions: ["orders.read"],
        planFeature: "abandonedCarts",
      },
    ],
  },

  // ── Finance ───────────────────────────────────────────────
  {
    title: "Finance",
    icon: <PiWallet size={18} />,
    subItems: [
      {
        title: "Invoices",
        link: "/sales/invoices",
        icon: <PiReceipt size={18} />,
        permissions: ["billing.invoices.read"],
        planFeature: "invoicing",
      },
      {
        title: "Payments Received",
        link: "/sales/payments-received",
        icon: <PiReceipt size={18} />,
        permissions: ["billing.payments.read"],
      },
      {
        title: "Payment Links",
        link: "/sales/payment-links",
        icon: <PiCreditCard size={18} />,
        permissions: ["orders.read"],
        planFeature: "paymentLinks",
      },
      // Under Finance rather than its own group: Invoices and Payments
      // Received are money in, this is money out, and the point of
      // recording it is that the two combine into profit.
      {
        title: "Expenses",
        link: "/sales/expenses",
        icon: <PiTrendDown size={18} />,
        permissions: ["expenses.read"],
      },
    ],
  },
  {
    title: "Products",
    icon: <PiShoppingBag size={18} />,
    subItems: [
      {
        title: "Products",
        link: "/products",
        icon: <PiShoppingBag size={18} />,
        permissions: ["products.catalog.read"],
        exact: true,
      },
      {
        title: "Collections",
        link: "/collections",
        icon: <PiTag size={18} />,
        permissions: ["categories.catalog.read"],
      },
      {
        title: "Bundles",
        link: "/products/bundles",
        icon: <PiStack size={18} />,
        permissions: ["products.catalog.read"],
        planFeature: "bundles",
      },
      {
        title: "Reviews",
        link: "/reviews",
        icon: <PiStar size={18} />,
        permissions: ["reviews.read"],
        planFeature: "productReviews",
      },
    ],
  },
  {
    title: "Customers",
    icon: <PiUsers size={18} />,
    link: "/customers",
    permissions: ["customers.read"],
  },
  {
    title: "Inventory",
    icon: <PiWarehouse size={18} />,
    subItems: [
      {
        title: "Overview",
        link: "/inventory",
        icon: <PiWarehouse size={18} />,
        permissions: ["inventory.read"],
        exact: true,
      },
      {
        title: "Stock Movements",
        link: "/inventory/movements",
        icon: <PiArrowsClockwise size={18} />,
        permissions: ["inventory.adjustments.read"],
      },
      // Enterprise-only (multiLocation/dispatch) — stays in its natural
      // home for every viewer; filterMenu still marks it locked (with a
      // tooltip) for anyone without access, it just isn't pulled out into
      // a separate group anymore.
      {
        title: "Transfers",
        link: "/inventory/transfers",
        icon: <PiArrowsClockwise size={18} />,
        permissions: ["inventory.transfers.read"],
        planFeature: "multiLocation",
      },
      {
        title: "Dispatches",
        link: "/inventory/dispatches",
        icon: <PiTruck size={18} />,
        permissions: ["inventory.dispatches.read"],
        planFeature: "dispatch",
        badgeKey: "dispatchesCount",
      },
    ],
  },
  // ── Bookings (services catalog + appointments) ──────────────
  // Vertical-specific (only useful to service/appointment-based
  // merchants), gated to Starter+ to match the backend's own check in
  // booking-checkout.service.ts's assertEnabled(). Its position within
  // `main` is also promoted/demoted at render time based on whether the
  // merchant actually has any services set up — see admin-sidebar.tsx.
  {
    title: "Bookings",
    icon: <PiCalendarCheck size={18} />,
    planFeature: "bookings",
    subItems: [
      {
        title: "Services",
        link: "/bookings/services",
        icon: <PiTag size={18} />,
        permissions: ["bookings.services.read"],
      },
      {
        // Both the calendar and the filterable appointments list live
        // here now (a view toggle on the page) — no separate
        // "Appointments" nav item.
        title: "Schedule",
        link: "/bookings/schedule",
        icon: <PiCalendarCheck size={18} />,
        permissions: ["bookings.availability.read"],
      },
    ],
  },
  // ── Marketing ─────────────────────────────────────────────
  // Promotions (checkout incentives, configured once) and Marketing
  // (actively reaching out to customers) are both "grow sales" tools —
  // merged into one group so they don't each sit at two items apiece.
  {
    title: "Marketing",
    icon: <PiEnvelopeSimple size={18} />,
    subItems: [
      {
        title: "Discounts",
        link: "/marketing/discounts",
        icon: <PiTicket size={18} />,
        planFeature: "discountCodes",
        permissions: ["discounts.manage_view"],
      },
      {
        title: "Loyalty",
        link: "/loyalty",
        icon: <PiGift size={18} />,
        permissions: ["loyalty.read"],
        planFeature: "loyaltyProgram",
      },
      {
        title: "Campaigns",
        link: "/marketing/campaigns",
        icon: <PiEnvelopeSimple size={18} />,
        permissions: ["campaigns.read"],
        planFeature: "emailCampaigns",
      },
      {
        title: "Credits",
        link: "/marketing/credits",
        icon: <PiCoins size={18} />,
        permissions: ["credits.read"],
        planFeature: "emailCampaigns",
      },
      // Was a standalone Settings page item — moved here since it's
      // campaign-branding config a merchant reaches for alongside
      // Campaigns, not account-level configuration.
      {
        title: "Email Configuration",
        link: "/settings/email-configuration",
        icon: <PiGearSix size={18} />,
      },
    ],
  },
  {
    title: "Content",
    icon: <PiFolderSimple size={18} />,
    permissions: ["blog.posts.read"],
    subItems: [
      {
        title: "Files",
        link: "/content/files",
        icon: <PiFolderSimple size={18} />,
      },
      {
        title: "Blog posts",
        link: "/content/blog",
        icon: <PiNewspaper size={18} />,
        planFeature: "blogPosts",
      },
    ],
  },
  {
    title: "Analytics",
    icon: <PiChartBar size={18} />,
    link: "/analytics",
    permissions: ["analytics.read"],
    planFeature: "analyticsDeep",
  },
  // Sits beside Analytics deliberately: the two answer different
  // questions from the same place. Analytics is for reading on screen,
  // Reports is for producing a file to send on or file away.
  {
    title: "Reports",
    icon: <PiFileArrowDown size={18} />,
    link: "/reports",
    permissions: ["reports.read"],
    planFeature: "revenueReports",
  },

  {
    title: "Website",
    link: "/online-store",
    icon: <PiGlobe size={18} />,
    permissions: ["stores.read"],
  },

  // Was reachable only from the account popup at the bottom of the
  // sidebar (SidebarUserMenu) — easy to miss entirely. Surfaced here too
  // as the conventional last item; links to the existing /settings hub
  // page, which already fans out into every category (payments, tax,
  // domains, staff, ...) with its own permission/plan filtering, so this
  // doesn't need to duplicate that structure in the nav tree.
  { type: "divider", title: "Account" },
  {
    title: "Settings",
    link: "/settings",
    icon: <PiGearSix size={18} />,
  },
];
