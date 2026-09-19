"use client";

import { useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { LuImport } from "react-icons/lu";
import { PiChartLine, PiReceipt } from "react-icons/pi";

import { Button } from "@/shared/ui/button";
import { DataTable } from "@/shared/ui/data-table";
import Loading from "@/shared/ui/loading";
import PageHeader from "@/shared/ui/page-header";
import { EmptyState } from "@/shared/ui/empty-state";
import { useAuthPermissions } from "@/lib/auth/use-permissions";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { hasPermission } from "@/lib/auth/has-permission";
import { useFormatMoney } from "@/shared/utils/format-money";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/shared/ui/tabs";
import { useSession } from "next-auth/react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useGetMySubscription } from "@/features/subscription/hooks/use-subscriptions";
import { isEnterprisePlan } from "@/features/subscription/config/plan-tier";

import { useExpenses } from "../hooks/use-expenses";
import { ExpenseReportsTab } from "./expense-reports-tab";
import { ExpenseBulkUploadModal } from "./expense-bulk-upload-modal";
import type { Expense } from "../types/expense.type";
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

  const router = useRouter();
  const { money } = useFormatMoney();

  // Enterprise has the reports hub in the sidebar, so a second door to
  // three of its cards would be clutter. Everyone else has no hub at
  // all — this tab is the only way they reach Profit & Loss.
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const { data: subscription } = useGetMySubscription(session, axios);
  const showReportsTab = !isEnterprisePlan(subscription?.plan?.name);
  const { activeStoreId } = useStoreScope();
  const [range] = useState(thisMonth);
  const [importOpen, setImportOpen] = useState(false);
  const qc = useQueryClient();

  const { expenses, total, totalAmount, isLoading, deleteExpense } =
    // Scoped to the active store, like every other list here: a merchant
    // running two shops should not see one shop's rent while looking at
    // the other's.
    useExpenses({
      from: range.from,
      to: range.to,
      storeId: activeStoreId ?? undefined,
      limit: 100,
    });

  const openNew = () => router.push("/sales/expenses/new");

  const openEdit = (expense: Expense) => {
    if (!canUpdate) return;
    router.push(`/sales/expenses/${expense.id}`);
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

  const listBody = (
    <>
      {total === 0 ? (
        <EmptyState
          illustration={{ src: "/illustrations/clumsy.svg", alt: "" }}
          title="Nothing recorded this month"
          description="Log what the business spends — rent, transport, data — and it counts against your sales to show what you really made."
          primaryAction={
            canCreate
              ? { label: "Record expense", onClick: openNew }
              : undefined
          }
          secondaryAction={
            canCreate
              ? {
                  label: "Import a spreadsheet",
                  onClick: () => setImportOpen(true),
                }
              : undefined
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
    </>
  );

  return (
    <div className="space-y-4">
      <PageHeader
        title="Expenses"
        description="What the business spends, so profit is what you actually made."
        tooltip="Recorded against a category and, optionally, a supplier. Attach a receipt and it stays private to your account."
      >
        {canCreate ? (
          <>
            <Button variant="outline" onClick={() => setImportOpen(true)}>
              <LuImport size={16} />
              Import
            </Button>
            <Button onClick={openNew}>
              <Plus className="size-4" />
              Record expense
            </Button>
          </>
        ) : null}
      </PageHeader>

      {showReportsTab ? (
        <Tabs defaultValue="list">
          <TabsList>
            {/* Icons rather than labels alone: the two tabs are the same
                data seen two ways — the ledger and the summary of it —
                and a receipt against a chart says that faster than the
                words do. */}
            <TabsTrigger value="list" className="gap-2">
              <PiReceipt className="size-4" aria-hidden />
              Expenses
            </TabsTrigger>
            <TabsTrigger value="reports" className="gap-2">
              <PiChartLine className="size-4" aria-hidden />
              Reports
            </TabsTrigger>
          </TabsList>
          <TabsContent value="list" className="mt-4 space-y-4">
            {listBody}
          </TabsContent>
          <TabsContent value="reports" className="mt-4">
            <ExpenseReportsTab />
          </TabsContent>
        </Tabs>
      ) : (
        listBody
      )}
      <ExpenseBulkUploadModal
        isOpen={importOpen}
        onClose={() => setImportOpen(false)}
        storeId={activeStoreId}
        // An import creates expenses, categories and suppliers, so all
        // three lists are stale afterwards.
        onSuccess={() => {
          void qc.invalidateQueries({ queryKey: ["expenses"] });
        }}
      />
    </div>
  );
}
