import {
  FaClipboardCheck,
  FaBuilding,
  FaStore,
  FaFileInvoiceDollar,
  FaReceipt,
  FaCalendarCheck,
} from "react-icons/fa";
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
  /**
   * Hidden until the company has a product, the same signal the sidebar
   * uses. For settings that configure selling physical stock —
   * shipping rates, product colours — which a services-only merchant
   * has nothing to apply.
   *
   * Never set on anything needed to create that first product, so the
   * hiding can always undo itself.
   */
  stockDependent?: boolean;
  /**
   * Shown only while the selected store takes bookings, like every other
   * piece of booking UI (bookings are per store).
   */
  bookingsOnly?: boolean;
};

/**
 * Settings is reached from the cog in the top nav, and holds the pages a
 * merchant changes once and leaves: the business itself, and the
 * paperwork it sends.
 *
 * Delivery & Payments, Storefront and Developer used to be here too.
 * They now have their own sidebar sections (Store Setup, Storefront,
 * Developer) and are deliberately not duplicated here — one home per
 * page, so there is never a question of which door is the real one.
 */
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
    title: "Audit Logs",
    description:
      "Track important actions and configuration changes across your account.",
    link: "/settings/audit-logs",
    icon: <FaClipboardCheck size={20} />,
    permissions: ["audit.logs.read"],
  },
  // ── Bookings ─────────────────────────────────────────────
  // Set once for how bookings work; they used to sit in Schedule's header.
  {
    category: "Bookings",
    title: "Bookings",
    description:
      "Whether you approve each booking, and where bookings take place.",
    link: "/settings/bookings",
    icon: <FaCalendarCheck size={20} />,
    permissions: ["bookings.availability.read"],
    planFeature: "bookings",
    bookingsOnly: true,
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
];
