"use client";

import type { DataTableMobileRowProps } from "@/shared/ui/data-table";
import { Badge } from "@/shared/ui/badge";
import type { ShippingOption } from "../hooks/use-shipping-options";
import { useFormatMoney } from "@/shared/utils/format-money";
import { getActiveInactiveVariant } from "@/shared/lib/status-variants";
import { ShippingFeeSummary } from "./shipping-fee-summary";
import { shippingCoverageLabel } from "./shipping-coverage";
import { ShippingOptionActions } from "./shipping-option-actions";

export function ShippingOptionMobileRow({
  row,
  table,
  onRowClick,
}: DataTableMobileRowProps<ShippingOption>) {
  const opt = row.original;
  const { money } = useFormatMoney();
  const meta = (table.options.meta ?? {}) as {
    onEdit?: (row: ShippingOption) => void;
    onDelete?: (row: ShippingOption) => void;
    onToggle?: (row: ShippingOption) => void;
    canUpdate?: boolean;
    canDelete?: boolean;
  };

  return (
    <div
      className={[
        "px-4 py-4",
        onRowClick ? "cursor-pointer active:bg-muted/40" : "",
      ].join(" ")}
      onClick={() => onRowClick?.(opt)}
    >
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="text-sm font-semibold truncate">{opt.name}</div>
              <div className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
                <Badge
                  variant={getActiveInactiveVariant(opt.isActive)}
                  className="h-5 px-2 text-[11px]"
                >
                  {opt.isActive ? "Active" : "Inactive"}
                </Badge>
                <span className="text-muted-foreground/60">•</span>
                <span className="truncate">
                  {shippingCoverageLabel(opt, 3)}
                </span>
              </div>
            </div>

            <div
              className="shrink-0"
              onClick={(e) => e.stopPropagation()}
              onPointerDown={(e) => e.stopPropagation()}
              onKeyDown={(e) => e.stopPropagation()}
            >
              <ShippingOptionActions
                opt={opt}
                onEdit={meta.onEdit}
                onToggle={meta.onToggle}
                onDelete={meta.onDelete}
                canUpdate={meta.canUpdate !== false}
                canDelete={meta.canDelete !== false}
              />
            </div>
          </div>

          <div className="mt-3 flex items-center justify-between gap-3 text-xs">
            <span className="text-muted-foreground">Fee</span>
            <span className="font-medium text-foreground">
              <ShippingFeeSummary opt={opt} money={money} align="end" />
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
