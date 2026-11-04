"use client";

import type { DataTableMobileRowProps } from "@/shared/ui/data-table";
import { CustomerLink } from "@/features/customers/ui/customer-link";
import type { AbandonedCart } from "../types/abandoned-cart.type";
import { Badge } from "@/shared/ui/badge";
import { useFormatMoney } from "@/shared/utils/format-money";
import { format, parseISO, isValid } from "date-fns";
import { getRecoveryEmailVariant } from "@/shared/lib/status-variants";

function fmt(iso: string | null | undefined) {
  if (!iso) return "—";
  const d = parseISO(iso);
  return isValid(d) ? format(d, "MMM d, yyyy · HH:mm") : "—";
}

export function AbandonedCartsMobileRow({
  row,
  onRowClick,
}: DataTableMobileRowProps<AbandonedCart>) {
  const c = row.original;
  const { money } = useFormatMoney();
  const name = [c.customerFirstName, c.customerLastName]
    .filter(Boolean)
    .join(" ");

  return (
    <div
      className={["p-4", onRowClick ? "cursor-pointer active:bg-muted/40" : ""].join(" ")}
      onClick={() => onRowClick?.(c)}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="font-medium text-sm truncate">
            {name ? (
              <CustomerLink customerId={c.customerId}>{name}</CustomerLink>
            ) : (
              "Guest"
            )}
          </div>
          <div className="text-xs text-muted-foreground truncate">
            {c.customerEmail ?? "No email"}
          </div>
        </div>
        <div className="shrink-0">
          <Badge variant={getRecoveryEmailVariant(!!c.recoverySentAt)}>
            {c.recoverySentAt ? "Sent" : "Not sent"}
          </Badge>
        </div>
      </div>

      <div className="mt-3 space-y-2">
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs text-muted-foreground">Cart total</span>
          <span className="text-sm font-medium tabular-nums">
            {money(Number(c.total ?? 0), c.currency)}
          </span>
        </div>
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs text-muted-foreground">Items</span>
          <span className="text-sm">{c.itemCount ?? 0}</span>
        </div>
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs text-muted-foreground">Abandoned</span>
          <span className="text-sm text-muted-foreground">{fmt(c.abandonedAt)}</span>
        </div>
        {c.storeName && (
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs text-muted-foreground">Store</span>
            <span className="text-sm">{c.storeName}</span>
          </div>
        )}
      </div>
    </div>
  );
}
