"use client";

import { useMemo, useState } from "react";
import { useSession } from "next-auth/react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import PageHeader from "@/shared/ui/page-header";
import Loading from "@/shared/ui/loading";
import { DataTable } from "@/shared/ui/data-table";
import { Button } from "@/shared/ui/button";
import { Plus } from "lucide-react";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { EmptyState } from "@/shared/ui/empty-state";
import { discountColumns } from "./discount-columns";
import { DiscountFormSheet } from "./discount-form-sheet";
import { DiscountRedemptionsSheet } from "./discount-redemptions-sheet";
import type { DiscountValues } from "../schema/discount.schema";
import type { DiscountCode } from "../types/discount.type";
import {
  useCreateDiscountCode,
  useGetDiscountCodes,
  useUpdateDiscountCode,
} from "../hooks/use-discounts";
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
    axios
  );

  const createDiscount = useCreateDiscountCode(session, axios);
  const updateDiscount = useUpdateDiscountCode(session, axios);

  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<"create" | "edit">("create");
  const [selected, setSelected] = useState<DiscountCode | null>(null);

  const [redemptionsOpen, setRedemptionsOpen] = useState(false);
  const [redemptionsTarget, setRedemptionsTarget] =
    useState<DiscountCode | null>(null);

  const cols = useMemo(
    () =>
      discountColumns({
        onEdit: (row) => {
          setSelected(row);
          setMode("edit");
          setOpen(true);
        },
        onViewRedemptions: (row) => {
          setRedemptionsTarget(row);
          setRedemptionsOpen(true);
        },
        canEdit: canUpdate,
        canDelete,
      }),
    [canUpdate, canDelete]
  );

  const onSubmit = async (values: DiscountValues) => {
    if (!activeStoreId) return;

    const payload = {
      code: values.code,
      description: values.description ?? undefined,
      type: values.type,
      value: values.value,
      minimumPurchaseAmount: values.minimumPurchaseAmount,
      maxDiscountAmount: values.maxDiscountAmount,
      usageLimitTotal: values.usageLimitTotal,
      usageLimitPerCustomer: values.usageLimitPerCustomer,
      eligibility: values.eligibility,
      startsAt: values.startsAt ?? undefined,
      endsAt: values.endsAt ?? undefined,
      isActive: values.isActive,
    };

    if (mode === "create") {
      await createDiscount.mutateAsync({ ...payload, storeId: activeStoreId });
      return;
    }

    if (!selected?.id) return;

    await updateDiscount.mutateAsync({
      id: selected.id,
      storeId: activeStoreId,
      input: payload,
    });
  };

  if (authStatus === "loading" || isLoading) return <Loading />;

  const openCreate = () => {
    setMode("create");
    setSelected(null);
    setOpen(true);
  };

  if (discounts.length === 0) {
    return (
      <section className="space-y-6">
        <PageHeader
          title="Discounts"
          description="Create discount codes your customers can redeem at checkout."
        >
          {canCreate && (
            <Button onClick={openCreate}>
              <Plus className="mr-2 h-4 w-4" />
              Create Discount
            </Button>
          )}
        </PageHeader>

        <EmptyState
          illustration={{ src: "/illustrations/float.svg", alt: "" }}
          title="No discount codes yet"
          description="Create a percentage, fixed-amount, or free-shipping code and share it with customers — track redemptions as they come in."
          primaryAction={
            canCreate
              ? { label: "Create Discount", onClick: openCreate }
              : undefined
          }
        />

        <DiscountFormSheet
          open={open}
          onClose={() => setOpen(false)}
          mode={mode}
          initialValues={selected}
          onSubmit={onSubmit}
          isSubmitting={createDiscount.isPending || updateDiscount.isPending}
        />
      </section>
    );
  }

  return (
    <section className="space-y-6">
      <PageHeader
        title="Discounts"
        description="Create discount codes your customers can redeem at checkout."
      >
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

      <DiscountFormSheet
        open={open}
        onClose={() => setOpen(false)}
        mode={mode}
        initialValues={selected}
        onSubmit={onSubmit}
        isSubmitting={createDiscount.isPending || updateDiscount.isPending}
      />

      <DiscountRedemptionsSheet
        open={redemptionsOpen}
        onClose={() => setRedemptionsOpen(false)}
        discount={redemptionsTarget}
      />
    </section>
  );
}
