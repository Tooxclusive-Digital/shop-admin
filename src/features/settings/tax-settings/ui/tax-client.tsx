"use client";

import { Percent } from "lucide-react";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { Button } from "@/shared/ui/button";
import { DataTable } from "@/shared/ui/data-table";
import { FilterChips } from "@/shared/ui/filter-chips";
import type { Tax } from "../types/tax.type";
import { taxColumns } from "./tax-columns";
import { useGetTaxes, useSetDefaultTax } from "../hooks/use-taxes";
import Loading from "@/shared/ui/loading";
import PageHeader from "@/shared/ui/page-header";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { TaxMobileRow } from "./tax-mobile-row";
import { EmptyState } from "@/shared/ui/empty-state";
import { useAuthPermissions } from "@/lib/auth/use-permissions";
import { useBillingPermissions } from "@/features/finance/hooks/use-billing-permissions";

type Tab = "active" | "inactive" | "all";

const TABS: { value: Tab; label: string }[] = [
  { value: "all", label: "All" },
  { value: "active", label: "Active" },
  { value: "inactive", label: "Inactive" },
];

export function TaxClient() {
  const router = useRouter();
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const { activeStoreId } = useStoreScope();
  const { permissions } = useAuthPermissions();
  const { canCreateTax, canUpdateTax, canDeleteTax } =
    useBillingPermissions(permissions);

  const [tab, setTab] = useState<Tab>("all");

  const activeParam =
    tab === "all" ? undefined : tab === "active" ? true : false;

  const { data: taxes = [], isLoading } = useGetTaxes(
    { active: activeParam, storeId: activeStoreId },
    session,
    axios,
  );

  const setDefault = useSetDefaultTax(session, axios);

  const cols = useMemo(
    () =>
      taxColumns({
        onEdit: (row) => router.push(`/settings/tax-settings/${row.id}`),
        onSetDefault: async (row) => {
          await setDefault.mutateAsync(row.id);
        },
        canEdit: canUpdateTax,
        canDelete: canDeleteTax,
      }),
    [router, setDefault, canUpdateTax, canDeleteTax],
  );

  // The filter keeps its place while its own list loads.
  if (isLoading && tab === "all") return <Loading />;

  if (tab === "all" && taxes.length === 0) {
    return (
      <div>
        <PageHeader title="Taxes" />
        <EmptyState
          icon={<Percent />}
          title="No tax rates yet"
          description="Add a rate, such as VAT, and choose whether it's charged on your website, in Point of Sale, or both."
          primaryAction={
            canCreateTax
              ? {
                  label: "Add tax",
                  onClick: () => router.push("/settings/tax-settings/new"),
                }
              : undefined
          }
        />
      </div>
    );
  }

  return (
    <div>
      <PageHeader title="Taxes">
        {canCreateTax && (
          <Button onClick={() => router.push("/settings/tax-settings/new")}>
            Add tax
          </Button>
        )}
      </PageHeader>

      <DataTable
        columns={cols}
        data={taxes}
        isLoading={isLoading}
        showSearch={false}
        mobileRow={TaxMobileRow}
        onRowClick={
          canUpdateTax
            ? (row) => router.push(`/settings/tax-settings/${row.id}`)
            : undefined
        }
        toolbarLeft={<FilterChips value={tab} onChange={setTab} chips={TABS} />}
        emptyState={{
          title: tab === "active" ? "No active taxes" : "No inactive taxes",
        }}
        tableMeta={{
          onEdit: (row: Tax) => router.push(`/settings/tax-settings/${row.id}`),
          onSetDefault: async (row: Tax) => {
            await setDefault.mutateAsync(row.id);
          },
          refetchKey: ["billing", "taxes", "list", "all"],
          canEdit: canUpdateTax,
          canDelete: canDeleteTax,
        }}
      />
    </div>
  );
}
