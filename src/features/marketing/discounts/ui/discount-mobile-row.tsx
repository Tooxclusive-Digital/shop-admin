"use client";

import type { DataTableMobileRowProps } from "@/shared/ui/data-table";
import { facts, MobileListRow } from "@/shared/ui/mobile-list-row";
import { RELATED_LINK } from "@/shared/config/link-styles";
import { RowActions } from "@/shared/ui/row-actions";
import type { DiscountCode } from "../types/discount.type";
import { DiscountStatusBadge, formatValue } from "./discount-columns";

/** A discount on a phone: the code, what it takes off and for whom, and how
 * often it's been used, which opens the list of uses. */
export function DiscountMobileRow({
  row,
  table,
  onRowClick,
}: DataTableMobileRowProps<DiscountCode>) {
  const r = row.original;
  const meta = (table.options.meta ?? {}) as {
    onEdit?: (row: DiscountCode) => void;
    onViewRedemptions?: (row: DiscountCode) => void;
    canEdit?: boolean;
    canDelete?: boolean;
  };
  const value = formatValue(r);
  const used = Number(r.timesRedeemed ?? 0);

  return (
    <MobileListRow
      onClick={onRowClick && (() => onRowClick(r))}
      title={<span className="font-mono">{r.code}</span>}
      lines={[
        facts(
          r.type === "free_shipping" ? value : `${value} off`,
          r.eligibility === "first_time_customer"
            ? "First-time customers"
            : "All customers",
        ),
        r.description,
        <button
          key="usage"
          type="button"
          className={`[font-size:inherit] ${RELATED_LINK}`}
          onClick={() => meta.onViewRedemptions?.(r)}
        >
          {r.usageLimitTotal != null
            ? `Used ${used} of ${r.usageLimitTotal} times`
            : `Used ${used} time${used === 1 ? "" : "s"}`}
        </button>,
      ]}
      status={<DiscountStatusBadge r={r} />}
      actions={
        <RowActions
          row={r}
          onEdit={() => meta.onEdit?.(r)}
          deleteEndpoint={`/api/discounts/${r.id}?storeId=${r.storeId}`}
          refetchKey={["marketing", "discounts"]}
          canEdit={meta.canEdit}
          canDelete={meta.canDelete}
        />
      }
    />
  );
}
