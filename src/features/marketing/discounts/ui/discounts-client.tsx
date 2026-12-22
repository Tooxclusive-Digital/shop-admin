"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import PageHeader from "@/shared/ui/page-header";
import Loading from "@/shared/ui/loading";
import { DataTable } from "@/shared/ui/data-table";
import { Button } from "@/shared/ui/button";
import { Plus, TicketPercent } from "lucide-react";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { EmptyState } from "@/shared/ui/empty-state";
import { discountColumns } from "./discount-columns";
import { DiscountMobileRow } from "./discount-mobile-row";
import { DiscountRedemptionsSheet } from "./discount-redemptions-sheet";
import type { DiscountCode } from "../types/discount.type";
import { useGetDiscountCodes } from "../hooks/use-discounts";
import { useAuthPermissions } from "@/lib/auth/use-permissions";
import { useDiscountPermissions } from "../hooks/use-discount-permissions";

export default function DiscountsClient() {
  const { data: session, status: authStatus } = useSession();
  const axios = useAxiosAuth();
  const { activeStoreId } = useStoreScope();
  const { permissions } = useAuthPermissions();
  const { canCreate, canUpdate, canDelete } =
    useDiscountPermissions(permissions);

  const { data: discounts = [], isLoading } = useGetDiscountCodes(
    { storeId: activeStoreId },
    session,
    axios,
  );

  const router = useRouter();

  const [redemptionsOpen, setRedemptionsOpen] = useState(false);
  const [redemptionsTarget, setRedemptionsTarget] =
    useState<DiscountCode | null>(null);

  // The desktop columns and the phone rows share these.
  const actions = useMemo(
    () => ({
      onEdit: (row: DiscountCode) =>
        router.push(`/marketing/discounts/${row.id}`),
      onViewRedemptions: (row: DiscountCode) => {
        setRedemptionsTarget(row);
        setRedemptionsOpen(true);
      },
      canEdit: canUpdate,
      canDelete,
    }),
    [canUpdate, canDelete, router],
  );
  const cols = useMemo(() => discountColumns(actions), [actions]);

  if (authStatus === "loading" || isLoading) return <Loading />;

  const openCreate = () => router.push("/marketing/discounts/new");

  if (discounts.length === 0) {
    return (
      <section className="space-y-6">
        <PageHeader title="Discounts">
          {canCreate && (
            <Button onClick={openCreate}>
              <Plus className="mr-2 h-4 w-4" />
              Create Discount
            </Button>
          )}
        </PageHeader>

        <EmptyState
          icon={<TicketPercent />}
          title="No discount codes yet"
          description="Create a percentage, fixed-amount, or free-shipping code and share it with customers — track redemptions as they come in."
          primaryAction={
            canCreate
              ? { label: "Create Discount", onClick: openCreate }
              : undefined
          }
        />
      </section>
    );
  }

  return (
    <section className="space-y-6">
      <PageHeader title="Discounts">
        {canCreate && (
          <Button onClick={openCreate}>
            <Plus className="mr-2 h-4 w-4" />
            Create Discount
          </Button>
        )}
      </PageHeader>

      <DataTable
        columns={cols}
        data={discounts}
        mobileRow={DiscountMobileRow}
        onRowClick={canUpdate ? actions.onEdit : undefined}
        tableMeta={actions}
        filterKey="code"
        filterPlaceholder="Search discount codes..."
        emptyState={{
          title: "No discount codes yet",
          description: "Create a discount code to get started.",
          action: canCreate ? (
            <Button onClick={openCreate}>
              <Plus className="mr-2 h-4 w-4" />
              Create Discount
            </Button>
          ) : undefined,
        }}
      />

      <DiscountRedemptionsSheet
        open={redemptionsOpen}
        onClose={() => setRedemptionsOpen(false)}
        discount={redemptionsTarget}
      />
    </section>
  );
}
