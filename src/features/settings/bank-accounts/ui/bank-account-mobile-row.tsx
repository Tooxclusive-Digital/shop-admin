"use client";

import * as React from "react";
import type { DataTableMobileRowProps } from "@/shared/ui/data-table";
import { Badge } from "@/shared/ui/badge";
import { RowActions } from "@/shared/ui/row-actions";
import type { BankAccount } from "../hooks/use-bank-accounts";

function maskAccountNumber(value: string) {
  if (!value) return "";
  return value.length <= 4 ? value : `••••${value.slice(-4)}`;
}

export function BankAccountMobileRow({
  row,
  table,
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
  if (a.usableForInvoice) uses.push("Invoices");
  if (a.usableForCheckout) uses.push("Checkout");
  if (a.defaultForCard) uses.push("Card");
  if (a.isPayoutAccount) uses.push("Payouts");

  return (
    <div className="p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="font-medium truncate">{a.label}</div>
          <div className="mt-0.5 truncate text-sm text-muted-foreground">
            {a.accountName}
          </div>
          <div className="mt-1 text-sm tabular-nums">
            {maskAccountNumber(a.accountNumber)}
            <span className="text-muted-foreground"> · {a.bankName}</span>
          </div>

          <div className="mt-2 flex flex-wrap items-center gap-2">
            {a.verifiedAt && <Badge variant="outline">Verified</Badge>}
            {uses.map((u) => (
              <Badge key={u} variant="secondary" className="font-normal">
                {u}
              </Badge>
            ))}
          </div>
        </div>

        <RowActions
          row={a}
          onEdit={() => meta.onEdit?.(a)}
          deleteEndpoint={`/api/billing/bank-accounts/${a.id}`}
          refetchKey={["billing", "bank-accounts"]}
          canEdit={meta.canEdit ?? true}
          canDelete={meta.canDelete ?? true}
        />
      </div>
    </div>
  );
}
