"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { Badge } from "@/shared/ui/badge";
import { RowActions } from "@/shared/ui/row-actions";
import type { BankAccount } from "../hooks/use-bank-accounts";

/** Mask all but the last four digits — a full account number on screen is
 * more exposure than a settings list needs, and the last four is what a
 * merchant recognises their own account by. */
function maskAccountNumber(value: string) {
  if (!value) return "";
  return value.length <= 4 ? value : `••••${value.slice(-4)}`;
}

export const bankAccountColumns = ({
  onEdit,
  canEdit = true,
  canDelete = true,
}: {
  onEdit: (row: BankAccount) => void;
  canEdit?: boolean;
  canDelete?: boolean;
}): ColumnDef<BankAccount>[] => [
  {
    accessorKey: "label",
    header: "Label",
    cell: ({ row }) => (
      <span className="font-medium">{row.original.label}</span>
    ),
  },
  {
    accessorKey: "accountName",
    header: "Account name",
  },
  {
    accessorKey: "accountNumber",
    header: "Account",
    cell: ({ row }) => (
      <span className="whitespace-nowrap">
        {maskAccountNumber(row.original.accountNumber)}
        <span className="text-muted-foreground"> · {row.original.bankName}</span>
      </span>
    ),
  },
  {
    id: "verified",
    header: "Verified",
    cell: ({ row }) =>
      row.original.verifiedAt ? (
        <Badge variant="outline">Verified</Badge>
      ) : (
        // Not an error state. Verification is only possible for NGN accounts
        // (Paystack lists no banks outside it), so a UK account is
        // permanently unverified and that's correct, not a problem to fix.
        <span className="text-xs text-muted-foreground">—</span>
      ),
  },
  {
    id: "usedFor",
    header: "Used for",
    cell: ({ row }) => {
      const uses: string[] = [];
      if (row.original.usableForInvoice) uses.push("Invoices");
      if (row.original.usableForCheckout) uses.push("Checkout");
      if (row.original.defaultForCard) uses.push("Card");
      if (row.original.isPayoutAccount) uses.push("Payouts");

      if (uses.length === 0) {
        return <span className="text-xs text-muted-foreground">Not in use</span>;
      }

      return (
        <div className="flex flex-wrap gap-1">
          {uses.map((u) => (
            <Badge key={u} variant="secondary" className="font-normal">
              {u}
            </Badge>
          ))}
        </div>
      );
    },
  },
  {
    id: "actions",
    cell: ({ row }) => (
      <RowActions
        row={row.original}
        onEdit={() => onEdit(row.original)}
        deleteEndpoint={`/api/billing/bank-accounts/${row.original.id}`}
        refetchKey={["billing", "bank-accounts"]}
        canEdit={canEdit}
        canDelete={canDelete}
      />
    ),
  },
];
