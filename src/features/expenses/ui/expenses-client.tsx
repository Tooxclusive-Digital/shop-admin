"use client";

import { useMemo, useState } from "react";
import { Plus } from "lucide-react";

import { Button } from "@/shared/ui/button";
import { DataTable } from "@/shared/ui/data-table";
import Loading from "@/shared/ui/loading";
import PageHeader from "@/shared/ui/page-header";
import { EmptyState } from "@/shared/ui/empty-state";
import { useAuthPermissions } from "@/lib/auth/use-permissions";
import { hasPermission } from "@/lib/auth/has-permission";
import { useFormatMoney } from "@/shared/utils/format-money";

import { useExpenses } from "../hooks/use-expenses";
import type { Expense, ExpenseInput } from "../types/expense.type";
import { ExpenseFormDialog } from "./expense-form-dialog";
import { expenseColumns } from "./expense-columns";

/** First and last day of the current month, YYYY-MM-DD. */
function thisMonth() {
  const now = new Date();
  const iso = (d: Date) =>
    new Date(d.getTime() - d.getTimezoneOffset() * 60000)
      .toISOString()
      .slice(0, 10);
  return {
    from: iso(new Date(now.getFullYear(), now.getMonth(), 1)),
    to: iso(new Date(now.getFullYear(), now.getMonth() + 1, 0)),
  };
}

export function ExpensesClient() {
  const { permissions } = useAuthPermissions();
  const canCreate = hasPermission(permissions, ["expenses.create"]);
  const canUpdate = hasPermission(permissions, ["expenses.update"]);
  const canDelete = hasPermission(permissions, ["expenses.delete"]);

  const { money } = useFormatMoney();
  const [range] = useState(thisMonth);
  const [editing, setEditing] = useState<Expense | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);

  const {
    expenses,
    total,
    totalAmount,
    isLoading,
    createExpense,
    updateExpense,
    deleteExpense,
  } = useExpenses({ from: range.from, to: range.to, limit: 100 });

  const openNew = () => {
    setEditing(null);
    setIsFormOpen(true);
  };

  const openEdit = (expense: Expense) => {
    if (!canUpdate) return;
    setEditing(expense);
    setIsFormOpen(true);
  };

  const handleSubmit = async (values: ExpenseInput) => {
    if (editing) {
      await updateExpense.mutateAsync({ id: editing.id, payload: values });
    } else {
      await createExpense.mutateAsync(values);
    }
    setIsFormOpen(false);
    setEditing(null);
  };

  const columns = useMemo(
    () =>
      expenseColumns({
        money,
        canDelete,
        onDelete: (expense) => deleteExpense.mutateAsync(expense.id),
      }),
    [money, canDelete, deleteExpense],
  );

  if (isLoading) return <Loading />;

  return (
    <div className="space-y-4">
      <PageHeader
        title="Expenses"
        description="What the business spends, so profit is what you actually made."
        tooltip="Recorded against a category and, optionally, a supplier. Attach a receipt and it stays private to your account."
      >
        {canCreate ? (
          <Button onClick={openNew}>
            <Plus className="size-4" />
            Record expense
          </Button>
        ) : null}
      </PageHeader>

      {total === 0 ? (
        <EmptyState
          illustration={{ src: "/illustrations/clumsy.svg", alt: "" }}
          title="Nothing recorded this month"
          description="Log what the business spends — rent, transport, data — and it counts against your sales to show what you really made."
          primaryAction={
            canCreate ? { label: "Record expense", onClick: openNew } : undefined
          }
        />
      ) : (
        <>
          {/* The figure a merchant came for, above the detail rather than
              buried in a footer they have to scroll to. */}
          <div className="flex flex-wrap items-baseline gap-x-2 rounded-md border bg-muted/40 px-4 py-3">
            <span className="text-sm text-muted-foreground">
              Spent this month
            </span>
            <span className="text-lg font-semibold tabular-nums">
              {money(totalAmount)}
            </span>
            <span className="text-xs text-muted-foreground">
              across {total} {total === 1 ? "expense" : "expenses"}
            </span>
          </div>

          <DataTable
            columns={columns}
            data={expenses}
            showSearch={false}
            onRowClick={canUpdate ? openEdit : undefined}
            emptyState={{
              title: "Nothing recorded this month",
              description: "Record an expense to see it here.",
            }}
          />
        </>
      )}

      <ExpenseFormDialog
        open={isFormOpen}
        expense={editing}
        onClose={() => {
          setIsFormOpen(false);
          setEditing(null);
        }}
        onSubmit={handleSubmit}
        isSubmitting={createExpense.isPending || updateExpense.isPending}
      />
    </div>
  );
}
