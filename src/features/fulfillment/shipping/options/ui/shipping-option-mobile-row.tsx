"use client";

import type { DataTableMobileRowProps } from "@/shared/ui/data-table";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { FaPen, FaTrash } from "react-icons/fa6";
import type { ShippingOption } from "../hooks/use-shipping-options";
import { useFormatMoney } from "@/shared/utils/format-money";
import { getActiveInactiveVariant } from "@/shared/lib/status-variants";
import { ShippingFeeSummary } from "./shipping-fee-summary";
import { shippingCoverageLabel } from "./shipping-coverage";

export function ShippingOptionMobileRow({
  row,
  table,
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
    <div className="px-4 py-4">
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="text-sm font-semibold truncate">{opt.name}</div>
              <div className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
                {meta.canUpdate !== false ? (
                  <button
                    type="button"
                    onClick={() => meta.onToggle?.(opt)}
                    className="focus:outline-none"
                  >
                    <Badge
                      variant={getActiveInactiveVariant(opt.isActive)}
                      className="h-5 px-2 text-[10px] cursor-pointer"
                    >
                      {opt.isActive ? "Active" : "Inactive"}
                    </Badge>
                  </button>
                ) : (
                  <Badge
                    variant={getActiveInactiveVariant(opt.isActive)}
                    className="h-5 px-2 text-[10px]"
                  >
                    {opt.isActive ? "Active" : "Inactive"}
                  </Badge>
                )}
                <span className="text-muted-foreground/60">•</span>
                <span className="truncate">
                  {shippingCoverageLabel(opt, 3)}
                </span>
              </div>
            </div>

            <div
              className="shrink-0 flex items-center gap-1"
              onClick={(e) => e.stopPropagation()}
              onPointerDown={(e) => e.stopPropagation()}
            >
              {meta.canUpdate !== false && (
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8"
                  onClick={() => meta.onEdit?.(opt)}
                >
                  <FaPen className="h-3.5 w-3.5" />
                </Button>
              )}
              {meta.canDelete !== false && (
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 text-destructive hover:text-destructive"
                  onClick={() => meta.onDelete?.(opt)}
                >
                  <FaTrash className="h-3.5 w-3.5" />
                </Button>
              )}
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
