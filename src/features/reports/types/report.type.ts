import {
  PiChartLineUp,
  PiCreditCard,
  PiInvoice,
  PiPackage,
  PiPercent,
  PiTag,
  PiTrendDown,
} from "react-icons/pi";

export type ReportGroup =
  | "sales"
  | "expenses"
  | "receivables"
  | "payments"
  | "catalog"
  | "inventory"
  | "tax";

/**
 * Period reports need a date range; snapshot reports describe the present
 * moment and take none. Drives whether the range picker is shown.
 */
export type ReportKind = "period" | "snapshot";

export type ReportFilter = "customerId" | "locationId" | "discountCodeId";

export type ReportDefinition = {
  key: string;
  title: string;
  description: string;
  /** What the figures are measured against, shown under the title. */
  basis?: string;
  group: ReportGroup;
  kind: ReportKind;
  filters?: ReportFilter[];
  /** The range it opens on, when this month isn't right (a sales rate). */
  defaultPreset?: "30d";
  /** False while defined but not yet implemented. */
  available?: boolean;
};

export type ReportDatePreset = {
  value: string;
  label: string;
};

export type ReportCatalogue = {
  reports: ReportDefinition[];
  datePresets: ReportDatePreset[];
};

export type RunReportInput = {
  reportKey: string;
  preset?: string;
  from?: string;
  to?: string;
  format?: "csv" | "excel";
  storeId?: string;
  customerId?: string;
  locationId?: string;
};

/** One line per group, so a heading explains itself on the hub. */
export const REPORT_GROUP_BLURBS: Record<ReportGroup, string> = {
  receivables: "What customers owe you, and how overdue it is.",
  payments: "Money received, and how long it took to arrive.",
  sales: "Revenue, products and promotions over a period.",
  expenses: "What the business spent, and on what.",
  tax: "Tax collected, ready for filing.",
  inventory: "Stock levels and movements across locations.",
  catalog: "Your products and variants as they stand.",
};

/** Labels for the group headings, in the order they should appear. */
export const REPORT_GROUP_LABELS: Record<ReportGroup, string> = {
  receivables: "Receivables",
  payments: "Payments",
  sales: "Sales",
  expenses: "Expenses",
  tax: "Tax",
  inventory: "Inventory",
  catalog: "Catalog",
};

export const REPORT_GROUP_ORDER: ReportGroup[] = [
  "receivables",
  "payments",
  "sales",
  "expenses",
  "tax",
  "inventory",
  "catalog",
];

/**
 * Icon per group rather than per report: 16 distinct icons would be
 * decoration, while a shared one per group reinforces the grouping.
 */
export function reportIcon(group: ReportGroup) {
  switch (group) {
    case "receivables":
      return PiInvoice;
    case "payments":
      return PiCreditCard;
    case "sales":
      return PiChartLineUp;
    case "expenses":
      // The same icon the sidebar uses for Expenses, so the two read as
      // the same thing seen from different places.
      return PiTrendDown;
    case "tax":
      return PiPercent;
    case "inventory":
      return PiPackage;
    case "catalog":
      return PiTag;
  }
}

/**
 * The URL form of a report key.
 *
 * Keys are snake_case internally because they map to service methods,
 * but /reports/ar-aging-summary reads better than the underscored form.
 * The backend normalises hyphens back, so this is purely cosmetic — and
 * one helper means links and API calls can never disagree about it.
 */
export function reportSlug(key: string): string {
  return key.replace(/_/g, "-");
}
