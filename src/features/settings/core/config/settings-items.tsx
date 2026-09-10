import {
  FaUsersCog,
  FaClipboardCheck,
  FaBuilding,
  FaStore,
  FaMapMarkedAlt,
  FaCreditCard,
  FaPercentage,
  FaFileInvoiceDollar,
  FaReceipt,
  FaPlug,
  FaCode,
  FaUserTie,
  FaGlobe,
  FaPalette,
  FaUniversity,
} from "react-icons/fa";
import { FaTruckFast } from "react-icons/fa6";
import type { ReactNode } from "react";
import type { PlanFeatureKey } from "@/features/subscription/config/plan-features.map";

export type SettingsItem = {
  category: string;
  title: string;
  description: string;
  link: string;
  icon: ReactNode;
  permissions?: readonly string[];
  planFeature?: PlanFeatureKey;
};

export const settingsItems: readonly SettingsItem[] = [
  // ── Organization ─────────────────────────────────────────
  // Profile lives at /profile (outside Settings) and is reached via the
  // avatar menu — it isn't org-wide configuration, so it has no tile here.
  {
    category: "Organization",
    title: "Business Details",
    description:
      "Configure your business name, timezone, and company-wide defaults.",
    link: "/settings/account",
    icon: <FaBuilding size={20} />,
    permissions: ["settings.read", "settings.manage_general"],
  },
  {
    category: "Organization",
    title: "Stores",
    description: "Manage your stores and storefront settings.",
    link: "/settings/stores",
    icon: <FaStore size={20} />,
    permissions: ["stores.read"],
  },
  {
    category: "Organization",
    title: "Team & Access Control",
    description:
      "Manage team members, roles, permissions, and security policies.",
    link: "/settings/access-control",
    icon: <FaUsersCog size={20} />,
    permissions: ["users.read", "roles.read", "permissions.read"],
  },
  {
    category: "Organization",
    title: "Audit Logs",
    description:
      "Track important actions and configuration changes across your account.",
    link: "/settings/audit-logs",
    icon: <FaClipboardCheck size={20} />,
    permissions: ["audit.logs.read"],
  },

  // ── Delivery & Payments ──────────────────────────────────
  // These four were one "Store Setup" category holding eight items —
  // more than half the page, and united only by not fitting elsewhere.
  // A merchant looking for their invoice logo had to scan a bucket that
  // also contained DNS records.
  //
  // The old grouping was justified as mirroring the mobile app's "Store
  // Setup" cluster. Mobile has since split it: see more-sections.ts,
  // where Delivery & Payments was "pulled up to its own top-level
  // section to cut a layer of nesting" and Website became its own
  // section too. Store Setup no longer exists there. This matches that
  // split, and takes mobile's name for the same set of items.
  {
    category: "Delivery & Payments",
    title: "Shipping",
    description: "Set up shipping zones, rates, and delivery options.",
    link: "/settings/shipping",
    icon: <FaTruckFast size={20} />,
    permissions: ["shipping.zones.read"],
  },
  {
    category: "Delivery & Payments",
    title: "Locations",
    description: "Manage warehouses and store locations for inventory.",
    link: "/settings/locations",
    icon: <FaMapMarkedAlt size={20} />,
    permissions: ["locations.read"],
    planFeature: "multiLocation",
  },
  {
    category: "Delivery & Payments",
    title: "Payment Methods",
    description: "Configure how customers can pay you.",
    link: "/settings/payment-methods",
    icon: <FaCreditCard size={20} />,
    permissions: ["payments.read"],
  },
  {
    // Not under Documents with the invoice template, where these used to
    // live: the same accounts are shown on invoices, at checkout, on quotes
    // and in booking deposit emails, so they aren't an invoice concern.
    category: "Delivery & Payments",
    title: "Bank Accounts",
    description: "The accounts customers pay into, and where payouts land.",
    link: "/settings/bank-accounts",
    icon: <FaUniversity size={20} />,
    permissions: ["payments.read"],
  },
  {
    category: "Delivery & Payments",
    title: "Tax Settings",
    description: "Configure tax rates and rules for your orders.",
    link: "/settings/tax-settings",
    icon: <FaPercentage size={20} />,
    permissions: ["billing.taxes.read", "settings.manage_tax"],
    planFeature: "taxSettings",
  },

  // ── Storefront ───────────────────────────────────────────
  // What the customer sees. Mobile groups the same idea as "Website".
  {
    category: "Storefront",
    title: "Domains",
    description:
      "Manage the website address customers use to reach your store.",
    link: "/settings/domains",
    icon: <FaGlobe size={20} />,
    permissions: ["stores.read"],
  },
  {
    category: "Storefront",
    title: "Colours",
    description:
      "Define the colours you sell, so storefront swatches match exactly.",
    link: "/settings/colours",
    icon: <FaPalette size={20} />,
    permissions: ["products.read"],
  },
  // ── Documents ────────────────────────────────────────────
  // Branding for the paperwork a customer receives. Arguably these
  // belong beside Invoices and Quotes rather than in Settings at all —
  // the same reasoning that moved Email Configuration into Marketing —
  // but that is a route change, not a regrouping, so it stays for now.
  {
    category: "Documents",
    title: "Invoice Template",
    description: "Customize the look and branding of your invoices.",
    link: "/settings/invoice-template",
    icon: <FaFileInvoiceDollar size={20} />,
    permissions: [
      "billing.invoiceTemplates.read",
      "billing.invoiceBranding.read",
    ],
  },
  {
    category: "Documents",
    title: "Quote Branding",
    description: "Customize the look and branding of your quotes.",
    link: "/settings/quote-branding",
    icon: <FaReceipt size={20} />,
    permissions: ["quotes.read"],
  },
  // ── Developer ────────────────────────────────────────────
  {
    category: "Developer",
    title: "Integrations",
    description: "Connect Google Analytics, Zoho, and other tools.",
    link: "/settings/integrations",
    icon: <FaPlug size={20} />,
    permissions: ["integrations.analytics.read", "integrations.zoho.read"],
    planFeature: "googleAnalytics",
  },
  {
    category: "Developer",
    title: "API & Webhooks",
    description: "Manage API keys and webhook endpoints.",
    link: "/settings/developers",
    icon: <FaCode size={20} />,
    permissions: ["apikeys.read"],
    // Was previously ungated — a self-serve merchant could reach this
    // page and try to create a key that the backend would 403 on
    // (apiAccess/webhooks are Enterprise-only). Gate matches enforcement.
    planFeature: "apiAccess",
  },
];
