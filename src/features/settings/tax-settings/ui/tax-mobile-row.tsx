// features/tax/ui/tax-mobile-row.tsx
"use client";

/* eslint-disable @typescript-eslint/no-explicit-any */
import type { DataTableMobileRowProps } from "@/shared/ui/data-table";
import type { Tax } from "../types/tax.type";
import { Badge } from "@/shared/ui/badge";
import { MobileListRow } from "@/shared/ui/mobile-list-row";
import { Button } from "@/shared/ui/button";
import { RowActions } from "@/shared/ui/row-actions";
import { getActiveInactiveVariant } from "@/shared/lib/status-variants";
import { formatRate } from "./tax-columns";

export function TaxMobileRow({
  row,
  table,
  onRowClick,
}: DataTableMobileRowProps<Tax>) {
  const t = row.original;

  // pass handlers via DataTable meta so mobile row can reuse your existing actions
  const meta = (table.options.meta ?? {}) as {
    onEdit?: (tax: Tax) => void;
    onSetDefault?: (tax: Tax) => void;
    refetchKey?: any;
    canEdit?: boolean;
    canDelete?: boolean;
  };

  return (
    <MobileListRow
      onClick={onRowClick && (() => onRowClick(t))}
      title={t.name ?? "—"}
      lines={[
        `${formatRate(Number(t.rateBps ?? 0))}, ${
          t.isInclusive ? "included in prices" : "added on top"
        }`,
        t.isDefault && "Your default tax",
      ]}
      status={
        <Badge variant={getActiveInactiveVariant(t.isActive)}>
          {t.isActive ? "Active" : "Inactive"}
        </Badge>
      }
      actions={
        <RowActions
          row={t as any}
          onEdit={() => meta.onEdit?.(t)}
          deleteEndpoint={`/api/taxes/${t.id}`}
          refetchKey={meta.refetchKey ?? ["billing", "taxes", "list", "all"]}
          canEdit={meta.canEdit}
          canDelete={meta.canDelete}
        />
      }
      footer={
        !t.isDefault && meta.canEdit ? (
          <Button
            size="sm"
            variant="clean"
            className="h-8"
            onClick={() => meta.onSetDefault?.(t)}
          >
            Set default
          </Button>
        ) : null
      }
    />
  );
}
