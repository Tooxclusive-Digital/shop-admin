import {
  FaUsersCog,
  FaClipboardCheck,
  FaBuilding,
  FaStore,
  FaUser,
  FaMapMarkedAlt,
  FaCreditCard,
  FaPercentage,
  FaFileInvoiceDollar,
  FaReceipt,
  FaPlug,
  FaCode,
  FaUserTie,
} from "react-icons/fa";
import { FaTruckFast } from "react-icons/fa6";
import { MdEmail } from "react-icons/md";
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
  // ── Personal ─────────────────────────────────────────────
  {
    category: "Personal",
    title: "Profile",
    description: "Update your name, avatar, and personal preferences.",
    link: "/settings/profile",
    icon: <FaUser size={20} />,
  },

  // ── Organization ─────────────────────────────────────────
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
    description: "Manage your stores, domains, and storefront settings.",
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

  // ── Marketing ────────────────────────────────────────────
  {
    category: "Marketing",
    title: "Email Configuration",
    description:
      "Configure your sender email, display name, logo, brand colour, and footer details for campaigns.",
    link: "/settings/email-configuration",
    icon: <MdEmail size={20} />,
  },

  // ── Fulfillment / Billing / Developer ────────────────────
  // Moved here from the sidebar's "Operations" group — these are
  // configure-once-and-forget settings, not day-to-day tools, so they
  // don't need permanent top-level nav real estate. Split into three
  // smaller categories (was one "Store Operations" group of 8) so the
  // page doesn't read as one undifferentiated wall of cards.
  {
    category: "Fulfillment",
    title: "Shipping",
    description: "Set up shipping zones, rates, and delivery options.",
    link: "/settings/shipping",
    icon: <FaTruckFast size={20} />,
    permissions: ["shipping.zones.read"],
  },
  {
    category: "Fulfillment",
    title: "Locations",
    description: "Manage warehouses and store locations for inventory.",
    link: "/settings/inventory/locations",
    icon: <FaMapMarkedAlt size={20} />,
    permissions: ["locations.read"],
    planFeature: "multiLocation",
  },
  {
    category: "Fulfillment",
    title: "Booking Staff",
    description: "Manage who performs your bookable services.",
    link: "/settings/booking/staff",
    icon: <FaUserTie size={20} />,
    permissions: ["bookings.resources.read"],
  },
  {
    category: "Billing",
    title: "Payment Methods",
    description: "Configure how customers can pay you.",
    link: "/settings/payment-methods",
    icon: <FaCreditCard size={20} />,
    permissions: ["payments.read"],
  },
  {
    category: "Billing",
    title: "Tax Settings",
    description: "Configure tax rates and rules for your orders.",
    link: "/settings/tax-settings",
    icon: <FaPercentage size={20} />,
    permissions: ["billing.taxes.read", "settings.manage_tax"],
    planFeature: "taxSettings",
  },
  {
    category: "Billing",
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
    category: "Billing",
    title: "Quote Branding",
    description: "Customize the look and branding of your quotes.",
    link: "/settings/quote-branding",
    icon: <FaReceipt size={20} />,
    permissions: ["quotes.read"],
  },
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
  },
];
