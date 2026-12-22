"use client";

import type { DataTableMobileRowProps } from "@/shared/ui/data-table";
import { facts, MobileListRow } from "@/shared/ui/mobile-list-row";
import { useFormatMoney } from "@/shared/utils/format-money";
import type { Expense } from "../types/expense.type";
import { ExpenseActions, formatDate, ReceiptLink } from "./expense-columns";

/** An expense on a phone: what it was for, who was paid and when; how much. */
export function ExpenseMobileRow({
  row,
  table,
  onRowClick,
}: DataTableMobileRowProps<Expense>) {
  const e = row.original;
  const { money } = useFormatMoney();
  const meta = (table.options.meta ?? {}) as {
    onDelete?: (row: Expense) => void;
  };

  return (
    <MobileListRow
      onClick={onRowClick && (() => onRowClick(e))}
      title={e.categoryName ?? e.supplierName ?? "Expense"}
      lines={[
        facts(e.categoryName && e.supplierName, e.note),
        formatDate(e.spentAt),
        e.coversFrom &&
          e.coversTo &&
          `Covers ${formatDate(e.coversFrom)} – ${formatDate(e.coversTo)}`,
      ]}
      amount={money(e.amount)}
      status={
        e.receiptUrl ? (
          <span className="text-[13px]">
            <ReceiptLink url={e.receiptUrl} />
          </span>
        ) : null
      }
      actions={
        meta.onDelete && <ExpenseActions e={e} onDelete={meta.onDelete} />
      }
    />
  );
}
