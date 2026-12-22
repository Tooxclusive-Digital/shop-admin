"use client";

import type { DataTableMobileRowProps } from "@/shared/ui/data-table";
import { Badge } from "@/shared/ui/badge";
import { MobileListRow } from "@/shared/ui/mobile-list-row";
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
    <MobileListRow
      onClick={onRowClick && (() => onRowClick(opt))}
      title={opt.name}
      lines={[
        shippingCoverageLabel(opt, 3),
        <span key="fee" className="text-foreground">
          <ShippingFeeSummary opt={opt} money={money} />
        </span>,
      ]}
      status={
        <Badge variant={getActiveInactiveVariant(opt.isActive)}>
          {opt.isActive ? "Active" : "Inactive"}
        </Badge>
      }
      actions={
        <ShippingOptionActions
          opt={opt}
          onEdit={meta.onEdit}
          onToggle={meta.onToggle}
          onDelete={meta.onDelete}
          canUpdate={meta.canUpdate !== false}
          canDelete={meta.canDelete !== false}
        />
      }
    />
  );
}
