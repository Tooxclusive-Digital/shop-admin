"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { useSession } from "next-auth/react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useStoreScope } from "@/lib/providers/store-scope-provider";

import {
  useGetShippingOptions,
  useDeleteShippingOption,
  useToggleShippingOption,
  type ShippingOption,
} from "../hooks/use-shipping-options";
import { shippingOptionColumns } from "./shipping-option-columns";
import { ShippingOptionMobileRow } from "./shipping-option-mobile-row";
import { useFormatMoney } from "@/shared/utils/format-money";

import { Button } from "@/shared/ui/button";
import { DataTable } from "@/shared/ui/data-table";
import { ConfirmDelete } from "@/shared/ui/confirm-delete";
import { FilterChips } from "@/shared/ui/filter-chips";
import {
  SHIPPING_HREF,
  SHIPPING_TAB_CHIPS,
  type ShippingTab,
} from "@/features/fulfillment/shipping-tabs";
import { toast } from "sonner";
import { useAuthPermissions } from "@/lib/auth/use-permissions";
import { useShippingPermissions } from "@/features/fulfillment/hooks/use-shipping-permissions";

export default function ShippingOptionsClient({
  tab,
  onTabChange,
}: {
  tab: ShippingTab;
  onTabChange: (t: ShippingTab) => void;
}) {
  const router = useRouter();
  const qc = useQueryClient();
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const { activeStoreId } = useStoreScope();
  const { money } = useFormatMoney();

  const { data: options = [], isLoading } = useGetShippingOptions(
    session,
    axios,
    activeStoreId,
  );
  const { mutateAsync: remove } = useDeleteShippingOption(session, axios);
  const { mutateAsync: toggle } = useToggleShippingOption(session, axios);
  const { permissions } = useAuthPermissions();
  const { canCreate, canUpdate, canDelete } =
    useShippingPermissions(permissions);

  // Asked before it goes: a delete from the row used to be instant.
  const [deleting, setDeleting] = useState<ShippingOption | null>(null);

  const openCreate = () => router.push(`${SHIPPING_HREF}/new`);
  const openEdit = (opt: ShippingOption) =>
    router.push(`${SHIPPING_HREF}/${opt.id}`);

  const handleToggle = async (opt: ShippingOption) => {
    try {
      await toggle(opt.id);
    } catch {
      toast.error("Failed to update status");
    }
  };

  const columns = shippingOptionColumns({
    onEdit: openEdit,
    onDelete: setDeleting,
    onToggle: handleToggle,
    canUpdate,
    canDelete,
    money,
  });

  return (
    <>
      <DataTable
        columns={columns}
        data={isLoading ? [] : options}
        filterKey="name"
        filterPlaceholder="Search shipping options..."
        mobileRow={ShippingOptionMobileRow}
        onRowClick={canUpdate ? openEdit : undefined}
        tableMeta={{
          onEdit: openEdit,
          onDelete: setDeleting,
          onToggle: handleToggle,
          canUpdate,
          canDelete,
        }}
        emptyState={{
          title: "No shipping options yet",
          description:
            "Add shipping options that customers can choose at checkout.",
          action: canCreate ? (
            <Button size="sm" onClick={openCreate}>
              Add option
            </Button>
          ) : undefined,
        }}
        toolbarLeft={
          <FilterChips<ShippingTab>
            value={tab}
            onChange={onTabChange}
            chips={SHIPPING_TAB_CHIPS}
            wrap={false}
            scrollable
          />
        }
        toolbarRight={
          canCreate ? (
            <Button onClick={openCreate}>
              Add option
            </Button>
          ) : undefined
        }
      />

      <ConfirmDelete
        open={!!deleting}
        onOpenChange={(open) => !open && setDeleting(null)}
        title={`Delete ${deleting?.name ?? "option"}?`}
        description="Customers can no longer choose it at checkout. To stop offering it for now, deactivate it instead."
        onConfirm={async () => {
          if (deleting) await remove(deleting.id);
        }}
        onDeleted={() =>
          void qc.invalidateQueries({ queryKey: ["shipping", "options"] })
        }
        rowKey={deleting?.id}
      />
    </>
  );
}
