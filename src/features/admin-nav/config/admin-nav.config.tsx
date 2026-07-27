import type { ReactNode } from "react";
import {
  MdDashboard,
  MdShoppingCart,
  MdOutlineInventory2,
  MdBarChart,
  MdArticle,
  MdCreditScore,
  MdEmail,
  MdLocalOffer,
} from "react-icons/md";
import {
  FaReceipt,
  FaFileAlt,
  FaMapMarkedAlt,
  FaPercentage,
  FaFileInvoiceDollar,
  FaTag,
  FaStar,
} from "react-icons/fa";
import { TbUsers } from "react-icons/tb";
import { hasPermission } from "@/lib/auth/has-permission";
import { BsFillBoxSeamFill } from "react-icons/bs";
import { BarcodeIcon } from "lucide-react";
import {
  FaCode,
  FaCreditCard,
  FaGlobe,
  FaPlug,
  FaTruckFast,
  FaWallet,
} from "react-icons/fa6";
import { RiMailSendLine } from "react-icons/ri";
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
    icon: <MdDashboard size={18} />,
    link: "/dashboard",
  },
  {
    title: "Products",
    icon: <BsFillBoxSeamFill size={18} />,
    subItems: [
      {
        title: "Products",
        link: "/products",
        icon: <BsFillBoxSeamFill size={18} />,
        permissions: ["products.catalog.read"],
        exact: true,
      },
      {
        title: "Collections",
        link: "/collections",
        icon: <FaTag size={18} />,
        permissions: ["categories.catalog.read"],
      },
      {
        title: "Bundles",
        link: "/products/bundles",
        icon: <BsFillBoxSeamFill size={18} />,
        permissions: ["products.catalog.read"],
        planFeature: "bundles",
      },
      {
        title: "Reviews",
        link: "/reviews",
        icon: <FaStar size={18} />,
        permissions: ["reviews.read"],
        planFeature: "productReviews",
      },
      {
        title: "Barcodes",
        link: "/barcodes",
        icon: <BarcodeIcon size={18} />,
        permissions: ["products.catalog.read"],
        planFeature: "barcodes",
      },
    ],
  },
  {
    title: "Sales",
    icon: <MdShoppingCart size={18} />,
    link: "/sales/orders",
    subItems: [
      {
        title: "Orders",
        link: "/sales/orders",
        icon: <MdShoppingCart size={18} />,
        permissions: ["orders.read"],
        badgeKey: "ordersCount",
        planFeature: "orders",
      },
      {
        title: "Quotes",
        link: "/sales/rfqs",
        icon: <FaReceipt size={18} />,
        permissions: ["quotes.read"],
        badgeKey: "quotesCount",
      },
      {
        title: "Abandoned Carts",
        link: "/sales/abandoned-carts",
        icon: <MdShoppingCart size={18} />,
        permissions: ["orders.read"],
        planFeature: "abandonedCarts",
      },
      {
        title: "Payment Links",
        link: "/sales/payment-links",
        icon: <FaCreditCard size={18} />,
        permissions: ["orders.read"],
        planFeature: "paymentLinks",
      },
    ],
  },

  // ── Finance ───────────────────────────────────────────────
  {
    title: "Finance",
    icon: <FaWallet size={18} />,
    subItems: [
      {
        title: "Invoices",
        link: "/sales/invoices",
        icon: <FaReceipt size={18} />,
        permissions: ["billing.invoices.read"],
        planFeature: "invoicing",
      },
      {
        title: "Payments Received",
        link: "/sales/payments-received",
        icon: <FaReceipt size={18} />,
        permissions: ["billing.payments.read"],
      },
    ],
  },
  {
    title: "Customers",
    icon: <TbUsers size={18} />,
    link: "/customers",
    permissions: ["customers.read"],
  },
  {
    title: "Inventory",
    icon: <MdOutlineInventory2 size={18} />,
    subItems: [
      {
        title: "Overview",
        link: "/inventory",
        icon: <MdOutlineInventory2 size={18} />,
        permissions: ["inventory.read"],
        exact: true,
      },
      {
        title: "Stock Movements",
        link: "/inventory/movements",
        icon: <MdOutlineInventory2 size={18} />,
        permissions: ["inventory.adjustments.read"],
      },
      {
        title: "Transfers",
        link: "/inventory/transfers",
        icon: <MdOutlineInventory2 size={18} />,
        permissions: ["inventory.transfers.read"],
        planFeature: "multiLocation",
      },
      {
        title: "Dispatches",
        link: "/inventory/dispatches",
        icon: <MdOutlineInventory2 size={18} />,
        permissions: ["inventory.dispatches.read"],
        planFeature: "dispatch",
        badgeKey: "dispatchesCount",
      },
    ],
  },
  {
    title: "Analytics",
    icon: <MdBarChart size={18} />,
    link: "/analytics",
    permissions: ["analytics.read"],
    planFeature: "analyticsDeep",
  },

  // ── Promotions ────────────────────────────────────────────
  // Incentives that apply at checkout — configured once, then they
  // just run. Distinct from Marketing below, which is about actively
  // reaching out to customers.
  {
    title: "Promotions",
    icon: <MdLocalOffer size={18} />,
    // Both children need Growth (see FEATURE_MIN_PLAN), so gating the
    // group is equivalent to gating each child — and the parent gets the
    // locked-with-tooltip upsell instead of reading as a normal group
    // whose contents happen to be disabled.
    planFeature: "discountCodes",
    subItems: [
      {
        title: "Discounts",
        link: "/marketing/discounts",
        icon: <MdLocalOffer size={18} />,
        planFeature: "discountCodes",
        permissions: ["discounts.manage_view"],
      },
      {
        title: "Loyalty",
        link: "/loyalty",
        icon: <MdCreditScore size={18} />,
        permissions: ["loyalty.read"],
        planFeature: "loyaltyProgram",
      },
    ],
  },

  // ── Marketing ─────────────────────────────────────────────
  // Credits stays here: it's email-sending credits, gated behind the
  // same emailCampaigns plan feature as Campaigns.
  {
    title: "Marketing",
    icon: <RiMailSendLine size={18} />,
    subItems: [
      {
        title: "Campaigns",
        link: "/marketing/campaigns",
        icon: <MdEmail size={18} />,
        permissions: ["campaigns.read"],
        planFeature: "emailCampaigns",
      },
      {
        title: "Credits",
        link: "/marketing/credits",
        icon: <MdCreditScore size={18} />,
        permissions: ["credits.read"],
        planFeature: "emailCampaigns",
      },
    ],
  },
  {
    title: "Content",
    icon: <FaFileAlt size={18} />,
    permissions: ["blog.posts.read"],
    subItems: [
      {
        title: "Files",
        link: "/content/files",
        icon: <FaFileAlt size={18} />,
      },
      {
        title: "Blogpost",
        link: "/content/blog",
        icon: <MdArticle size={18} />,
        planFeature: "blogPosts",
      },
    ],
  },

  // ── Operations ────────────────────────────────────────────
  {
    title: "Operations",
    icon: <FaPlug size={18} />,
    subItems: [
      {
        title: "Shipping",
        link: "/shipping",
        icon: <FaTruckFast size={18} />,
        permissions: ["shipping.zones.read"],
      },
      {
        title: "Locations",
        link: "/settings/inventory/locations",
        icon: <FaMapMarkedAlt size={18} />,
        permissions: ["locations.read"],
        planFeature: "multiLocation",
      },
      {
        title: "Payment Methods",
        link: "/settings/payment-methods",
        icon: <FaCreditCard size={18} />,
        permissions: ["payments.read"],
      },
      {
        title: "Tax Settings",
        link: "/settings/tax-settings",
        icon: <FaPercentage size={18} />,
        permissions: ["billing.taxes.read", "settings.manage_tax"],
        planFeature: "taxSettings",
      },
      {
        title: "Invoice Template",
        link: "/settings/invoice-template",
        icon: <FaFileInvoiceDollar size={18} />,
        permissions: [
          "billing.invoiceTemplates.read",
          "billing.invoiceBranding.read",
        ],
      },
      {
        title: "Quote Branding",
        link: "/settings/quote-branding",
        icon: <FaReceipt size={18} />,
        permissions: ["quotes.read"],
      },
      {
        title: "Integrations",
        link: "/settings/integrations",
        icon: <FaPlug size={18} />,
        permissions: ["integrations.analytics.read", "integrations.zoho.read"],
        planFeature: "googleAnalytics",
      },
      {
        title: "API & Webhooks",
        link: "/settings/developers",
        icon: <FaCode size={18} />,
        permissions: ["apikeys.read"],
      },
    ],
  },

  // ── Account & Setup ───────────────────────────────────────
  {
    title: "Website",
    link: "/online-store",
    icon: <FaGlobe size={18} />,
    permissions: ["stores.read"],
  },
];
