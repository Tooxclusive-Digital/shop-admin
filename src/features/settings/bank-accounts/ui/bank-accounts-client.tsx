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

  // The active store's accounts, and only its own. Held until the store is
  // known: unscoped, the list is every store's.
  // isPending covers the wait for the store as well as the fetch.
  const { data: accounts = [], isPending: isLoading } = useListBankAccounts({
    storeId: activeStoreId,
    enabled: !!activeStoreId,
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
        <PageHeader title="Bank accounts" />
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
      <PageHeader title="Bank accounts">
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
