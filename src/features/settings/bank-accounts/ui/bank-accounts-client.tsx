"use client";

import { Landmark } from "lucide-react";
import { useMemo } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/shared/ui/button";
import { DataTable } from "@/shared/ui/data-table";
import Loading from "@/shared/ui/loading";
import PageHeader from "@/shared/ui/page-header";
import { EmptyState } from "@/shared/ui/empty-state";
import { useAuthPermissions } from "@/lib/auth/use-permissions";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { usePaymentMethodPermissions } from "@/features/billing/payments/hooks/use-payment-method-permissions";
import {
  type BankAccount,
  useListBankAccounts,
} from "../hooks/use-bank-accounts";
import { bankAccountColumns } from "./bank-account-columns";
import { BankAccountMobileRow } from "./bank-account-mobile-row";

export function BankAccountsClient() {
  const router = useRouter();
  const { activeStoreId } = useStoreScope();
  const { permissions } = useAuthPermissions();
  const { canWrite } = usePaymentMethodPermissions(permissions);

  // Scoped to the active store: its own accounts plus the company-wide
  // ones. Unscoped, switching stores showed the same list either way,
  // including accounts belonging to a store the merchant wasn't looking at.
  const { data: accounts = [], isLoading } = useListBankAccounts({
    storeId: activeStoreId,
  });

  const goToEdit = (row: BankAccount) =>
    router.push(`/settings/bank-accounts/${row.id}`);

  const cols = useMemo(
    () =>
      bankAccountColumns({
        onEdit: goToEdit,
        canEdit: canWrite,
        canDelete: canWrite,
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [canWrite],
  );

  if (isLoading) return <Loading />;

  if (accounts.length === 0) {
    return (
      <div className="mx-auto space-y-6">
        <PageHeader
          title="Bank accounts"
          description="The accounts customers pay into"
          tooltip="One list, used when issuing an invoice, at checkout, on quotes, and in booking deposit emails. Nigerian accounts are verified with Paystack so a typo can't send a customer's money to the wrong place."
        />
        <EmptyState
          icon={<Landmark />}
          title="No bank accounts yet"
          description="Add the account customers should pay into. It'll be available on invoices, at checkout, and in booking deposit emails."
          primaryAction={
            canWrite
              ? {
                  label: "Add account",
                  onClick: () => router.push("/settings/bank-accounts/new"),
                }
              : undefined
          }
        />
      </div>
    );
  }

  return (
    <div className="mx-auto space-y-6">
      <PageHeader
        title="Bank accounts"
        description="The accounts customers pay into"
        tooltip="One list, used when issuing an invoice, at checkout, on quotes, and in booking deposit emails. Nigerian accounts are verified with Paystack so a typo can't send a customer's money to the wrong place."
      >
        {canWrite && (
          <Button
            size="sm"
            onClick={() => router.push("/settings/bank-accounts/new")}
          >
            Add account
          </Button>
        )}
      </PageHeader>

      <DataTable
        columns={cols}
        data={accounts}
        mobileRow={BankAccountMobileRow}
        tableMeta={{
          onEdit: goToEdit,
          canEdit: canWrite,
          canDelete: canWrite,
        }}
        emptyState={{
          title: "No bank accounts",
          description: "Add an account customers can pay into.",
        }}
      />
    </div>
  );
}
