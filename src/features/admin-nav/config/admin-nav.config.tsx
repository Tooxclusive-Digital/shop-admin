import type { ReactNode } from "react";
import {
  PiArrowCircleUp,
  PiArrowsClockwise,
  PiArrowsLeftRight,
  PiBagSimple,
  PiBank,
  PiBarcode,
  PiBuildings,
  PiCalendarBlank,
  PiCalendarCheck,
  PiChartBar,
  PiChartLine,
  PiClipboardText,
  PiCoins,
  PiCreditCard,
  PiEnvelopeOpen,
  PiEnvelopeSimple,
  PiFileText,
  PiFiles,
  PiFolders,
  PiGift,
  PiGlobeHemisphereWest,
  PiInvoice,
  PiLink,
  PiMapPinArea,
  PiMopedFront,
  PiNewspaper,
  PiNote,
  PiPackage,
  PiPaintBrush,
  PiPercent,
  PiPlugsConnected,
  PiReceipt,
  PiSealPercent,
  PiHandshake,
  PiHandshakeFill,
  PiKanban,
  PiPulse,
  PiListChecks,
  PiShoppingCart,
  PiShoppingCartSimple,
  PiPuzzlePiece,
  PiSparkle,
  PiSquaresFour,
  PiStack,
  PiStar,
  PiStorefront,
  PiTruck,
  PiUserGear,
  PiUsers,
  PiWallet,
  PiWarehouse,
  PiChatsCircle,
} from "react-icons/pi";
import { hasPermission } from "@/lib/auth/has-permission";
import {
  PlanFeatureKey,
  FEATURE_MIN_PLAN,
  planHasFeature,
  isSubscriptionUsable,
} from "@/features/subscription/config/plan-features.map";
import { ENTERPRISE_PLAN_NAME } from "@/features/subscription/config/plan-tier";
import { AGENT_PATH } from "@/features/agent/agent-paths";
import { AgentNavIcon } from "@/features/agent/ui/agent-nav-icon";

/** -----------------------------
 * Types
 * ------------------------------*/
export type Permission = string;
export type BadgeKey =
  | "ordersCount"
  | "quotesCount"
  | "dispatchesCount"
  | "followUpsDue"
  | "chatsNeedingYou";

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
  /**
   * Drawn as a filled panel rather than a plain row: Sales CRM, which we
   * want people to find (Tyler, 2026-12-01). Its pages still show only
   * while you're in it, like any other row's.
   */
  panel?: boolean;
  /** The panel header's icon, when it differs from the rail's. */
  panelIcon?: ReactNode;
  /** A small "+" on the panel's header, for people with the permissions. */
  quickAdd?: {
    label: string;
    href: string;
    permissions?: readonly Permission[];
  };
  /** A module group synthesized under "More" (Follow-ups, Payments, etc.)
   * rather than a real top-level nav section — rendered as a plain static
   * header + chevron, not a full interactive nav row. */
  isMoreGroup?: boolean;
};

type DividerItem = {
  type: "divider";
  title: string;
  name?: string;
  /** A heading that opens a page ("Plugins ›"), for people who can open it. */
  link?: string;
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
        // A row with a page of its own and pages under it: someone who
        // may not open the row's page can still reach the others, so it
        // becomes a plain group of those (opening the first), rather than
        // locking the lot. Someone who can read Reports but not Analytics
        // still gets Reports.
        if (item.link && item.subItems?.length) {
          const reachable = filterMenu(
            item.subItems,
            userPermissions,
            userPlanName,
            subscription,
          ).filter((s) => !isDivider(s) && !(s as NavItem).locked);
          if (reachable.length) {
            return { ...item, link: undefined, subItems: reachable };
          }
        }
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

      // The panel's "+" only for someone who may use it.
      const quickAdd =
        item.quickAdd &&
        hasPermission(userPermissions, item.quickAdd.permissions)
          ? item.quickAdd
          : undefined;

      return { ...item, subItems: visibleSubs, quickAdd };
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
    // A panel stays a panel, whatever is left in it.
    if (item.panel) return item;
    // A row with a page of its own keeps it: Analytics with only Reports
    // left is still Analytics, with Reports under it.
    if (item.link) return item;
    const subs = item.subItems;
    if (subs && subs.length === 1 && !isDivider(subs[0])) {
      const onlyChild = subs[0] as NavItem;
      // The row takes the child's title, so it takes the child's icon
      // too: Finance reduced to Payments shows a payments icon, not
      // Finance's coins.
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
/**
 * The day's work, one row per page people open daily (Settings has its
 * own list). No accordions: a row opens its page, and a row's other pages
 * show under it while you're in that section (NavMenuList "sections"
 * mode), the way Shopify's admin works. A row without a page of its own
 * (Sales, Sales CRM, Finance) opens its first page.
 *
 * Bookings is reshaped at render time (arrangeBookings): first for a
 * bookings-only store, or in labelled Bookings and Products blocks for a
 * store with both. Home and Chats sit at the top.
 * Analytics and Finance close the day's work; below them a "Plugins ›"
 * heading holds Sales CRM, Payment Links, Deliveries, Loyalty, Campaigns,
 * Reviews and Blog posts, each a row of its own (Tyler, 2026-12-10;
 * Payment Links moved there from Orders, and the Marketing group and
 * Customers → Reviews broken out, 2026-12-12; Deliveries from Inventory,
 * 2026-12-13). Discounts isn't a plugin: it sits above Analytics.
 *
 * Temi, the customer-facing agent, isn't here: it's set up rather than
 * worked in daily, so it's a settings page, with a way in beside the
 * bell (AgentTopBarLink).
 */
export const main: readonly MenuItem[] = [
  {
    title: "Home",
    icon: <PiSquaresFour size={22} />,
    link: "/dashboard",
  },
  // Conversations with customers (the website chat, later Instagram and
  // WhatsApp), the agent's and the team's, under Home (Tyler,
  // 2026-11-17). Counted by the chats waiting on the team. Shown once the
  // store has an agent or any chat (useAdminNavMenu).
  {
    title: "Chats",
    icon: <PiChatsCircle size={22} />,
    link: "/chats",
    permissions: ["inbox.read"],
    badgeKey: "chatsNeedingYou",
  },
  // The AI Assistant has no row here: it's opened from Ask in the top bar
  // and from Home (Tyler, 2026-12-06). Its page is still at /assistant.
  // No gap between Chats and Point of Sale (Tyler, 2026-12-10).

  // Its page narrows the sidebar to the icon rail, like the AI
  // Assistant's (config/nav-rail.ts). Same "orders" permission as Orders:
  // a sale here is a POS-channel order.
  {
    title: "Point of Sale",
    link: "/sales/transaction",
    icon: <PiBarcode size={22} />,
    permissions: ["orders.read"],
    planFeature: "pos",
  },
  {
    title: "Orders",
    link: "/sales/orders",
    icon: <PiShoppingCart size={22} />,
    permissions: ["orders.read"],
    badgeKey: "ordersCount",
    planFeature: "orders",
    // Orders that haven't happened yet, rarely opened on their own.
    subItems: [
      {
        title: "Abandoned Carts",
        link: "/sales/abandoned-carts",
        icon: <PiShoppingCartSimple size={22} />,
        permissions: ["orders.read"],
        planFeature: "abandonedCarts",
      },
    ],
  },
  // A sale's paperwork and money, in the order a sale meets them: quote,
  // invoice, payment (Tyler, 2026-12-17; the help articles already say
  // "Sales → Invoices"). No page of its own, so it opens the first one
  // the person can see; folded, it carries the quotes count. Invoices
  // goes when the invoicing plugin is off (PLUGIN_TITLES), and a group
  // left with one page becomes that page's row.
  {
    title: "Sales",
    icon: <PiInvoice size={22} />,
    subItems: [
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
        title: "Payments",
        link: "/sales/payments-received",
        icon: <PiArrowCircleUp size={22} />,
        permissions: ["billing.payments.read"],
      },
    ],
  },
  // Products and Inventory above Customers, as Shopify has them (Tyler,
  // 2026-12-17).
  {
    title: "Products",
    icon: <PiPackage size={22} />,
    link: "/products",
    permissions: ["products.catalog.read"],
    subItems: [
      // One row for both: neither is opened often. The page itself is
      // tabs (catalog-setup-client.tsx), gated on Collections'
      // permission since that is the tab it opens on.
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
    ],
  },
  {
    title: "Inventory",
    icon: <PiWarehouse size={22} />,
    link: "/inventory",
    permissions: ["inventory.read"],
    subItems: [
      {
        title: "Stock Movements",
        link: "/inventory/movements",
        icon: <PiArrowsLeftRight size={22} />,
        permissions: ["inventory.adjustments.read"],
      },
      // Enterprise-only (multiLocation/dispatch): filterMenu marks them
      // locked (with a tooltip) for anyone without access.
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
  {
    title: "Customers",
    icon: <PiUsers size={22} />,
    link: "/customers",
    permissions: ["customers.read"],
  },
  // Vertical-specific, gated to Starter+ to match the backend's own check
  // in booking-checkout.service.ts's assertEnabled(). Never shown as this
  // group: arrangeBookings lifts Schedule and Services into rows of their
  // own, placed by whether the store also sells products.
  {
    title: "Bookings",
    icon: <PiCalendarCheck size={22} />,
    planFeature: "bookings",
    subItems: [
      {
        // The calendar and the filterable appointments list live here
        // (a view toggle on the page). First: it's the screen a bookings
        // business opens every morning.
        title: "Schedule",
        link: "/bookings/schedule",
        icon: <PiCalendarBlank size={22} />,
        permissions: ["bookings.availability.read"],
      },
      {
        title: "Services",
        link: "/bookings/services",
        icon: <PiSparkle size={22} />,
        permissions: ["bookings.services.read"],
      },
    ],
  },
  // Not a plugin, so it sits with the everyday pages rather than under
  // Plugins (Tyler, 2026-12-12), just above Analytics as Shopify has it.
  {
    title: "Discounts",
    link: "/marketing/discounts",
    icon: <PiSealPercent size={22} />,
    planFeature: "discountCodes",
    permissions: ["discounts.manage_view"],
  },

  // Analytics is for reading on screen, Reports for producing a file to
  // send on or file away, a desk task for a finance team, which is why
  // Reports is Enterprise. Below Enterprise it's dropped and Analytics is
  // a plain row. The finance reports everyone wants (Profit & Loss and
  // the expense breakdowns) are a tab on Expenses instead.
  {
    title: "Analytics",
    icon: <PiChartBar size={22} />,
    link: "/analytics",
    permissions: ["analytics.read"],
    planFeature: "analyticsDeep",
    subItems: [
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
  // The business's money after the sale: what's on its way to the bank
  // (Payout, the Wallet page; hidden for Enterprise, which Paystack pays
  // directly) and money out (Expenses). What customers paid is under
  // Sales → Payments.
  {
    title: "Finance",
    icon: <PiCoins size={22} />,
    subItems: [
      {
        title: "Payout",
        link: "/wallet",
        icon: <PiWallet size={22} />,
        permissions: ["billing.payments.read"],
      },
      {
        title: "Expenses",
        link: "/sales/expenses",
        icon: <PiBagSimple size={22} />,
        permissions: ["expenses.read"],
      },
    ],
  },

  // Plugins: the features a merchant turns on rather than works in all
  // day, under a heading that opens the Plugins page (Tyler, 2026-12-10,
  // after Shopify's "Apps"). The heading shows for anyone who can open
  // that page, even with nothing turned on yet: it's how they find more
  // (useAdminNavMenu, withPluginsHeading).
  { type: "divider", title: "Plugins", name: "plugins", link: "/plugins" },

  // Sales CRM (was Deals): the work before a sale. Under Plugins, below
  // the screens staff open all day (Tyler, 2026-12-01: "too high, POS,
  // orders, invoices are day to day"), and drawn as a filled panel so
  // it's still found down here; its pages are tucked under it until
  // you're in Sales CRM. A paid add-on, so it shows only once the company
  // has Follow-ups on (see useAdminNavMenu), and only to roles that can
  // see deals. The pages keep their /sales addresses, which emails and
  // notifications link to.
  {
    title: "Sales CRM",
    icon: <PiHandshake size={22} />,
    panelIcon: <PiHandshakeFill size={22} />,
    panel: true,
    quickAdd: {
      label: "New deal",
      // The pipeline opens its quick-add on ?add=1.
      href: "/sales/pipeline?add=1",
      permissions: ["deals.create"],
    },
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

  // Selling something ad hoc, outside the shop: turned on rather than
  // worked in daily, so it sits with the plugins (Tyler, 2026-12-12; it
  // was under Orders). Its page keeps its /sales address.
  {
    title: "Payment Links",
    link: "/sales/payment-links",
    icon: <PiLink size={22} />,
    permissions: ["orders.read"],
    planFeature: "paymentLinks",
  },

  // Each plugin is a row of its own here, not tucked under a group
  // (Tyler, 2026-12-12). Invoices, Bundles, Abandoned Carts and Barcodes
  // are plugins too but stay beside the pages they belong to.

  // Taking orders to customers: a plugin since 2026-12-13 (it was under
  // Inventory), for stores with their own riders. For a rider (Logistics
  // Officer) it's often the only row they have.
  {
    title: "Deliveries",
    link: "/deliveries",
    icon: <PiMopedFront size={22} />,
    permissions: ["deliveries.read"],
    planFeature: "deliveries",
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
  // What customers say about what they bought or booked.
  {
    title: "Reviews",
    link: "/reviews",
    icon: <PiStar size={22} />,
    permissions: ["reviews.read"],
    planFeature: "productReviews",
  },
  {
    title: "Blog posts",
    icon: <PiNewspaper size={22} />,
    link: "/content/blog",
    permissions: ["blog.posts.read"],
    planFeature: "blogPosts",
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
  // Near the top, not with the occasional pages: a merchant who just
  // signed up sees an admin trimmed to almost nothing, and this is the
  // page that explains why and gives the rest back.
  {
    title: "Plugins",
    link: "/plugins",
    icon: <PiPuzzlePiece size={22} />,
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
  // The storefront's shopping assistant, beside the storefront's other
  // pages (Tyler, 2026-12-06): mostly set up rather than worked in. The
  // row reads as the name the merchant gave it (useSettingsMenu). Owners
  // and managers only, as the backend allows.
  {
    title: "Temi",
    link: AGENT_PATH,
    icon: <AgentNavIcon />,
    permissions: ["stores.update"],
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
    title: "Integrations",
    link: "/settings/integrations",
    icon: <PiPlugsConnected size={22} />,
    permissions: ["integrations.analytics.read", "integrations.zoho.read"],
    planFeature: "googleAnalytics",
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
 * Only the pages listed above (Plugins, Storefront, Credits and Files
 * included, though they live outside /settings): other /settings routes are
 * redirects left behind for old links (colours, staff, inventory).
 */
export function isSettingsPath(pathname: string): boolean {
  const under = (link: string) =>
    pathname === link || pathname.startsWith(link + "/");
  const links = settingsMenu.flatMap((item) => [
    item.link,
    ...(item.subItems ?? []).map((sub) =>
      isDivider(sub) ? undefined : sub.link,
    ),
  ]);
  return (
    pathname === "/settings" ||
    SETTINGS_SUBPAGES.some(under) ||
    links.some((link) => !!link && under(link))
  );
}
