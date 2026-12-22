// features/team-security/ui/roles-mobile-row.tsx
"use client";

import type { DataTableMobileRowProps } from "@/shared/ui/data-table";
import type { RoleRow } from "../types/user.type";

const ROLE_DESCRIPTIONS: Record<string, string> = {
  owner: "Full access to all settings, users, billing, and security.",
  admin: "Administrative access to manage users, roles, and system settings.",
  manager:
    "Manages day-to-day operations, users, and content with limited system access.",
  staff:
    "Handles operational tasks like orders, inventory, and customer support.",
  support: "Restricted access for customer assistance and troubleshooting.",
  accountant: "Access to billing, invoices, taxes, and financial reports.",
  marketing:
    "Manages promotions, discounts, storefront content, and campaigns.",
  warehouse:
    "Handles inventory, stock adjustments, and fulfillment operations.",
  warehouse_staff:
    "Packs and dispatches orders, moves stock, and can take deliveries out.",
  logistics_officer:
    "Looks after deliveries at their locations: hears when orders are paid or sent for dispatch, gives them to riders, follows each to the door, and can deliver too.",
};

function normalizeRoleKey(name: string) {
  return name.trim().toLowerCase().replace(/\s+/g, "_");
}

export function RolesMobileRow({ row }: DataTableMobileRowProps<RoleRow>) {
  const r = row.original;

  const normalized = normalizeRoleKey(r.name ?? "");
  const description =
    r.description ||
    ROLE_DESCRIPTIONS[normalized] ||
    "Custom role with configured permissions.";

  return (
    <div className="space-y-1 px-4 py-3">
      <div className="truncate text-[15px] font-medium capitalize">
        {r.name}
      </div>
      <div className="text-[13px] leading-relaxed text-muted-foreground">
        {description}
      </div>
    </div>
  );
}
