import type { ReactNode } from "react";
import {
  PiArrowCircleUp,
  PiArrowsClockwise,
  PiArrowsLeftRight,
  PiBagSimple,
  PiBank,
  PiBuildings,
  PiCalendarBlank,
  PiCalendarCheck,
  PiCashRegister,
  PiChartBar,
  PiChartLine,
  PiClipboardText,
  PiCode,
  PiCoins,
  PiCreditCard,
  PiEnvelopeOpen,
  PiEnvelopeSimple,
  PiFileText,
  PiFiles,
  PiFolderSimple,
  PiFolders,
  PiGift,
  PiGlobeHemisphereWest,
  PiInvoice,
  PiLink,
  PiMapPinArea,
  PiMegaphone,
  PiNewspaper,
  PiNote,
  PiPackage,
  PiPaintBrush,
  PiPercent,
  PiPlugsConnected,
  PiReceipt,
  PiShoppingBag,
  PiSealPercent,
  PiShoppingCart,
  PiHandshake,
  PiKanban,
  PiPulse,
  PiListChecks,
  PiShoppingCartSimple,
  PiPuzzlePiece,
  PiSparkle,
  PiSquaresFour,
  PiStack,
  PiStar,
  PiStorefront,
  PiTShirt,
  PiTruck,
  PiUserGear,
  PiUsers,
  PiWallet,
  PiWarehouse,
} from "react-icons/pi";
import { hasPermission } from "@/lib/auth/has-permission";
import {
  PlanFeatureKey,
  FEATURE_MIN_PLAN,
  planHasFeature,
  isSubscriptionUsable,
} from "@/features/subscription/config/plan-features.map";
import { ENTERPRISE_PLAN_NAME } from "@/features/subscription/config/plan-tier";

/** -----------------------------
 * Types
 * ------------------------------*/
export type Permission = string;
export type BadgeKey =
  "ordersCount" | "quotesCount" | "dispatchesCount" | "followUpsDue";

export type NavItem = {
  title: string;
  link?: string;
  icon?: ReactNode;
  permissions?: readonly Permission[];
  /** Shown when the user holds at least one of these (on top of `permissions`). */
  anyPermissions?: readonly Permission[];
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
  // trialEndsAt included because isSubscriptionUsable reads it — it
  // distinguishes a lapsed paid subscription, which gets a grace
  // window, from a trial that ran out and was never converted, which
  // does not. Omitting it here silently handed the grace period to
  // expired trials.
  subscription?: {
    status: string;
    currentPeriodEnd: string | null;
    trialEndsAt?: string | null;
  } | null,
): MenuItem[] {
  const subscriptionUsable = isSubscriptionUsable(subscription);

  const filtered = menu
    .map<MenuItem | null>((item) => {
      if (isDivider(item)) return item;

      // Missing permission: keep the item visible but disabled — no lock
      // icon, no tooltip, just non-interactive. Distinct from plan-gated
      // items, which stay clickable-to-upgrade with an explanatory tooltip.
      if (
        !hasPermission(userPermissions, item.permissions) ||
        (item.anyPermissions?.length &&
          !item.anyPermissions.some((p) => userPermissions.includes(p)))
      ) {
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
          const requiredPlan = FEATURE_MIN_PLAN[item.planFeature];

          // Enterprise is negotiated, not bought from a sidebar click.
          // Leaving the row as a mailto: advertised something the
          // merchant could not act on and pushed the screens they do
          // use further down — so it is dropped rather than locked.
          // Every other tier is still shown locked: those ARE a
          // purchase, and seeing what the next plan adds is the point.
          if (requiredPlan === ENTERPRISE_PLAN_NAME) return null;

          return {
            ...item,
            locked: true,
            requiredPlan,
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
      // The row takes the child's title, so it takes the child's icon
      // too: Marketing reduced to Discounts shows a discount icon, not
      // Marketing's megaphone.
      return {
        ...onlyChild,
        icon: onlyChild.icon ?? item.icon,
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
    icon: <PiSquaresFour size={22} />,
    link: "/dashboard",
  },
  {
    title: "Sales",
    icon: <PiShoppingCart size={22} />,
    link: "/sales/orders",
    subItems: [
      // Leads the group, not alphabetical/creation order — this is the
      // screen a merchant opens to ring up a sale in person, and it's
      // also what turning on Sales view now jumps straight into (see
      // useSalesView.toggleSalesView). Same "orders" permission as the
      // Orders row: POS is a POS-channel order, not a separate resource.
      {
        title: "POS",
        link: "/sales/transaction",
        icon: <PiCashRegister size={22} />,
        permissions: ["orders.read"],
        planFeature: "pos",
      },
      {
        title: "Orders",
        link: "/sales/orders",
        icon: <PiPackage size={22} />,
        permissions: ["orders.read"],
        badgeKey: "ordersCount",
        planFeature: "orders",
      },
      {
        title: "Quotes",
        link: "/sales/rfqs",
        icon: <PiFileText size={22} />,
        permissions: ["quotes.read"],
        badgeKey: "quotesCount",
      },
      {
        title: "Invoices",
        link: "/sales/invoices",
        icon: <PiNote size={22} />,
        permissions: ["billing.invoices.read"],
        planFeature: "invoicing",
      },
      {
        title: "Payments Received",
        link: "/sales/payments-received",
        icon: <PiArrowCircleUp size={22} />,
        permissions: ["billing.payments.read"],
      },
      {
        title: "Payment Links",
        link: "/sales/payment-links",
        icon: <PiLink size={22} />,
        permissions: ["orders.read"],
        planFeature: "paymentLinks",
      },
      {
        title: "Abandoned Carts",
        link: "/sales/abandoned-carts",
        icon: <PiShoppingCartSimple size={22} />,
        permissions: ["orders.read"],
        planFeature: "abandonedCarts",
      },
    ],
  },

  // ── Deals ─────────────────────────────────────────────────
  // The work before a sale, apart from Sales, which is sales already
  // moving (orders, quotes, invoices, payments). A paid add-on, so the
  // group shows only once the company has Follow-ups on (see
  // useAdminNavMenu), and only to roles that can see deals. The pages
  // keep their /sales addresses, which emails and notifications link to.
  {
    title: "Deals",
    icon: <PiHandshake size={22} />,
    link: "/sales/pipeline",
    permissions: ["deals.read"],
    subItems: [
      {
        title: "Pipeline",
        link: "/sales/pipeline",
        icon: <PiKanban size={22} />,
        permissions: ["deals.read"],
      },
      // Yours due today, overdue included, on the badge.
      {
        title: "Follow-ups",
        link: "/sales/follow-ups",
        icon: <PiListChecks size={22} />,
        permissions: ["deals.read"],
        badgeKey: "followUpsDue",
      },
      // What the team logged across the store's deals: owners and
      // managers only, the people who see every deal.
      {
        title: "Activities",
        link: "/sales/activities",
        icon: <PiPulse size={22} />,
        permissions: ["deals.read_all"],
      },
    ],
  },

  {
    title: "Products",
    icon: <PiShoppingBag size={22} />,
    subItems: [
      {
        title: "Products",
        link: "/products",
        icon: <PiTShirt size={22} />,
        permissions: ["products.catalog.read"],
        exact: true,
      },
      // One row for both: neither is opened often, and each used to
      // cost its own line for a screen that is mostly "set once, forget
      // it exists". The page itself is tabs — see
      // catalog-setup-client.tsx. Gated on Collections' permission,
      // since that is the tab it opens on; Colours' own permissions.read
      // check still applies once that tab is reached.
      {
        title: "Collections & Colours",
        link: "/collections",
        icon: <PiFolders size={22} />,
        permissions: ["categories.catalog.read"],
      },
      {
        title: "Bundles",
        link: "/products/bundles",
        icon: <PiStack size={22} />,
        permissions: ["products.catalog.read"],
        planFeature: "bundles",
      },
      {
        title: "Reviews",
        link: "/reviews",
        icon: <PiStar size={22} />,
        permissions: ["reviews.read"],
        planFeature: "productReviews",
      },
    ],
  },
  {
    title: "Customers",
    icon: <PiUsers size={22} />,
    link: "/customers",
    permissions: ["customers.read"],
  },
  {
    title: "Inventory",
    icon: <PiWarehouse size={22} />,
    subItems: [
      {
        title: "Overview",
        link: "/inventory",
        icon: <PiClipboardText size={22} />,
        permissions: ["inventory.read"],
        exact: true,
      },
      {
        title: "Stock Movements",
        link: "/inventory/movements",
        icon: <PiArrowsLeftRight size={22} />,
        permissions: ["inventory.adjustments.read"],
      },
      // Enterprise-only (multiLocation/dispatch) — stays in its natural
      // home for every viewer; filterMenu still marks it locked (with a
      // tooltip) for anyone without access, it just isn't pulled out into
      // a separate group anymore.
      {
        title: "Transfers",
        link: "/inventory/transfers",
        icon: <PiArrowsClockwise size={22} />,
        permissions: ["inventory.transfers.read"],
        planFeature: "multiLocation",
      },
      {
        title: "Dispatches",
        link: "/inventory/dispatches",
        icon: <PiTruck size={22} />,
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
    icon: <PiCalendarCheck size={22} />,
    planFeature: "bookings",
    subItems: [
      {
        title: "Services",
        link: "/bookings/services",
        icon: <PiSparkle size={22} />,
        permissions: ["bookings.services.read"],
      },
      {
        // Both the calendar and the filterable appointments list live
        // here now (a view toggle on the page) — no separate
        // "Appointments" nav item.
        title: "Schedule",
        link: "/bookings/schedule",
        icon: <PiCalendarBlank size={22} />,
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
    icon: <PiMegaphone size={22} />,
    subItems: [
      {
        title: "Discounts",
        link: "/marketing/discounts",
        icon: <PiSealPercent size={22} />,
        planFeature: "discountCodes",
        permissions: ["discounts.manage_view"],
      },
      {
        title: "Loyalty",
        link: "/loyalty",
        icon: <PiGift size={22} />,
        permissions: ["loyalty.read"],
        planFeature: "loyaltyProgram",
      },
      {
        title: "Campaigns",
        link: "/marketing/campaigns",
        icon: <PiEnvelopeSimple size={22} />,
        permissions: ["campaigns.read"],
        planFeature: "emailCampaigns",
      },
    ],
  },
  {
    title: "Content",
    icon: <PiFolderSimple size={22} />,
    permissions: ["blog.posts.read"],
    subItems: [
      {
        title: "Blog posts",
        link: "/content/blog",
        icon: <PiNewspaper size={22} />,
        planFeature: "blogPosts",
      },
    ],
  },
  // One group, as Shopify's Analytics holds Reports: Analytics is for
  // reading on screen, Reports for producing a file to send on or file
  // away — a desk task for a finance team, which is why the hub is
  // Enterprise. Below Enterprise the Reports row is dropped and the group
  // flattens back to a single Analytics row (flattenSingleSubMenus). The
  // three finance reports everyone wants (Profit & Loss and the expense
  // breakdowns) are offered as a tab on Expenses instead, so a merchant
  // without the hub still reaches them. See expense-reports-tab.tsx.
  {
    title: "Analytics",
    icon: <PiChartBar size={22} />,
    subItems: [
      {
        title: "Analytics",
        link: "/analytics",
        icon: <PiChartBar size={22} />,
        permissions: ["analytics.read"],
        planFeature: "analyticsDeep",
      },
      {
        title: "Reports",
        link: "/reports",
        icon: <PiChartLine size={22} />,
        // Any one side of the catalogue is enough; the page lists only
        // the reports the person may run.
        anyPermissions: [
          "reports.read",
          "reports.finance",
          "reports.inventory",
        ],
        planFeature: "comprehensiveReports",
      },
    ],
  },

  // Top level, not under Sales: money on its way to the merchant's bank,
  // local (Paystack's payouts) and international (SalesCenta's), in one
  // place. Replaces the Payouts item that used to sit under Sales. The
  // row says Payout; the page itself is titled Wallet. It and Expenses
  // sit together just above Plugins: the two money rows that aren't sales.
  {
    title: "Payout",
    link: "/wallet",
    icon: <PiWallet size={22} />,
    permissions: ["billing.payments.read"],
  },
  // Top level rather than grouped: everything else that touches money
  // is a sale and lives under Sales, which leaves Expenses with no
  // sibling to sit beside. It is also the one money page that is not a
  // sale — money out, not in — so a Sales heading would misdescribe it.
  {
    title: "Expenses",
    link: "/sales/expenses",
    icon: <PiBagSimple size={22} />,
    permissions: ["expenses.read"],
  },
  // Last row above More, not inside it: a merchant who just signed up
  // sees an admin trimmed to almost nothing, and this is the page that
  // explains why and gives the rest back. Buried in a collapsed section
  // they might never find it.
  {
    title: "Plugins",
    icon: <PiPuzzlePiece size={22} />,
    link: "/plugins",
    permissions: ["settings.read", "settings.manage_general"],
  },
];

/** -----------------------------
 * Settings sidebar
 * ------------------------------*/
/**
 * Every page a merchant sets once and comes back to rarely, in one list
 * that replaces the main nav while one of them is open — the way
 * Shopify's settings work. The main sidebar keeps only the day's work;
 * Settings sits pinned above the account row at its foot.
 *
 * Ordered by importance: what a store needs to sell first (who it is,
 * how it gets paid, how orders reach people, tax), then how the store
 * looks, then the team and the account, then the occasional pages.
 *
 * Mostly plain rows. Three groups fold into accordions because their
 * pages are siblings nobody opens alone: payments (how customers pay,
 * and where the money lands), what customers receive (emails, invoices,
 * quotes), and the developer pages. Rows inside a group are drawn as
 * text; each keeps an icon for when it stands alone (below).
 *
 * Items a person lacks permission for are left out rather than shown
 * disabled, and a group left with one page collapses to that page's row
 * (useSettingsMenu). Plan-gated pages stay visible and locked, like the
 * main nav, since those are an upgrade.
 */
export const settingsMenu: readonly NavItem[] = [
  {
    title: "Business details",
    link: "/settings/account",
    icon: <PiBuildings size={22} />,
    permissions: ["settings.read", "settings.manage_general"],
  },
  {
    title: "Stores",
    link: "/settings/stores",
    icon: <PiStorefront size={22} />,
    permissions: ["stores.read"],
  },
  {
    title: "Payments",
    icon: <PiCreditCard size={22} />,
    subItems: [
      {
        title: "Payment methods",
        link: "/settings/payment-methods",
        icon: <PiCreditCard size={22} />,
        permissions: ["payments.read"],
      },
      {
        title: "Bank accounts",
        link: "/settings/bank-accounts",
        icon: <PiBank size={22} />,
        permissions: ["payments.read"],
      },
    ],
  },
  {
    title: "Shipping",
    link: "/settings/shipping",
    icon: <PiTruck size={22} />,
    permissions: ["shipping.zones.read"],
  },
  {
    title: "Taxes",
    link: "/settings/tax-settings",
    icon: <PiPercent size={22} />,
    permissions: ["billing.taxes.read", "settings.manage_tax"],
    planFeature: "taxSettings",
  },
  // Designing the storefront, not visiting it: "View store" in the top
  // nav is the everyday door.
  {
    title: "Storefront",
    link: "/online-store",
    icon: <PiPaintBrush size={22} />,
    permissions: ["stores.read"],
  },
  {
    title: "Domains",
    link: "/settings/domains",
    icon: <PiGlobeHemisphereWest size={22} />,
    permissions: ["stores.read"],
  },
  {
    title: "Locations",
    link: "/settings/locations",
    icon: <PiMapPinArea size={22} />,
    permissions: ["locations.read"],
    planFeature: "multiLocation",
  },
  {
    title: "Users & access",
    link: "/settings/access-control",
    icon: <PiUserGear size={22} />,
    permissions: ["users.read", "roles.read", "permissions.read"],
  },
  {
    title: "Plan & billing",
    link: "/billing",
    icon: <PiReceipt size={22} />,
    permissions: ["subscription.read"],
  },
  // Only while the selected store takes bookings (useSettingsMenu), like
  // every other piece of booking UI.
  {
    title: "Bookings",
    link: "/settings/bookings",
    icon: <PiCalendarCheck size={22} />,
    permissions: ["bookings.availability.read"],
    planFeature: "bookings",
  },
  // What customers receive: the sender details on every transactional
  // email (orders, invoices, booking confirmations), and the look of
  // invoices and quotes.
  {
    title: "Emails & documents",
    icon: <PiEnvelopeOpen size={22} />,
    subItems: [
      {
        title: "Email",
        link: "/settings/email-configuration",
        icon: <PiEnvelopeOpen size={22} />,
      },
      {
        title: "Invoice template",
        link: "/settings/invoice-template",
        icon: <PiInvoice size={22} />,
        permissions: [
          "billing.invoiceTemplates.read",
          "billing.invoiceBranding.read",
        ],
      },
      {
        title: "Quote branding",
        link: "/settings/quote-branding",
        icon: <PiFileText size={22} />,
        permissions: ["quotes.read"],
      },
    ],
  },
  // A marketing-send balance, topped up now and then and otherwise left
  // alone between sends.
  {
    title: "Credits",
    link: "/marketing/credits",
    icon: <PiCoins size={22} />,
    permissions: ["credits.read"],
    planFeature: "emailCampaigns",
  },
  // Every file uploaded to the account (the API is /api/media), gated on
  // media.upload, the one permission that exists for it.
  {
    title: "Files",
    link: "/content/files",
    icon: <PiFiles size={22} />,
    permissions: ["media.upload"],
  },
  {
    title: "Developer",
    icon: <PiCode size={22} />,
    subItems: [
      {
        title: "Integrations",
        link: "/settings/integrations",
        icon: <PiPlugsConnected size={22} />,
        permissions: ["integrations.analytics.read", "integrations.zoho.read"],
        planFeature: "googleAnalytics",
      },
      {
        title: "API & webhooks",
        link: "/settings/developers",
        icon: <PiCode size={22} />,
        permissions: ["apikeys.read"],
        planFeature: "apiAccess",
      },
    ],
  },
  {
    title: "Audit logs",
    link: "/settings/audit-logs",
    icon: <PiClipboardText size={22} />,
    permissions: ["audit.logs.read"],
  },
];

/** Settings pages that aren't rows of their own: inviting someone is a
 *  step inside Users & access. */
const SETTINGS_SUBPAGES = ["/settings/invite"];

/**
 * Whether this path shows the settings sidebar instead of the main nav.
 * Only the pages listed above (Storefront, Credits and Files included,
 * though they live outside /settings): other /settings routes are
 * redirects left behind for old links (colours, staff, inventory).
 */
export function isSettingsPath(pathname: string): boolean {
  const under = (link: string) =>
    pathname === link || pathname.startsWith(link + "/");
  const links = settingsMenu.flatMap((item) => [
    item.link,
    ...(item.subItems ?? []).map((sub) => (isDivider(sub) ? undefined : sub.link)),
  ]);
  return (
    pathname === "/settings" ||
    SETTINGS_SUBPAGES.some(under) ||
    links.some((link) => !!link && under(link))
  );
}
