"use client";

import type { DataTableMobileRowProps } from "@/shared/ui/data-table";
import { Badge } from "@/shared/ui/badge";
import { facts, MobileListRow } from "@/shared/ui/mobile-list-row";
import { RowActions } from "@/shared/ui/row-actions";
import type { BankAccount } from "../hooks/use-bank-accounts";

function maskAccountNumber(value: string) {
  if (!value) return "";
  return value.length <= 4 ? value : `••••${value.slice(-4)}`;
}

export function BankAccountMobileRow({
  row,
  table,
  onRowClick,
}: DataTableMobileRowProps<BankAccount>) {
  const a = row.original;

  // Handlers arrive through DataTable meta so the mobile row reuses the same
  // actions as the desktop columns.
  const meta = (table.options.meta ?? {}) as {
    onEdit?: (acc: BankAccount) => void;
    canEdit?: boolean;
    canDelete?: boolean;
  };

  const uses: string[] = [];
  if (a.usableForInvoice) uses.push("invoices");
  if (a.usableForCheckout) uses.push("checkout");
  if (a.defaultForCard) uses.push("card");
  if (a.isPayoutAccount) uses.push("payouts");

  return (
    <MobileListRow
      onClick={onRowClick && (() => onRowClick(a))}
      title={a.label}
      lines={[
        a.accountName,
        facts(maskAccountNumber(a.accountNumber), a.bankName),
        uses.length > 0 && `Used for ${uses.join(", ")}`,
      ]}
      status={a.verifiedAt ? <Badge variant="success">Verified</Badge> : null}
      actions={
        <RowActions
          row={a}
          onEdit={() => meta.onEdit?.(a)}
          deleteEndpoint={`/api/billing/bank-accounts/${a.id}`}
          refetchKey={["billing", "bank-accounts"]}
          canEdit={meta.canEdit ?? true}
          canDelete={meta.canDelete ?? true}
        />
      }
    />
  );
}
