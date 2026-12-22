"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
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
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/shared/ui/alert-dialog";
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
  const [isDeleting, setIsDeleting] = useState(false);

  const openCreate = () => router.push(`${SHIPPING_HREF}/new`);
  const openEdit = (opt: ShippingOption) =>
    router.push(`${SHIPPING_HREF}/${opt.id}`);

  const handleDelete = async () => {
    if (!deleting) return;
    setIsDeleting(true);
    try {
      await remove(deleting.id);
      toast.success("Option deleted");
      setDeleting(null);
    } catch {
      toast.error("Failed to delete");
    } finally {
      setIsDeleting(false);
    }
  };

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

      <AlertDialog
        open={!!deleting}
        onOpenChange={(open) => !open && !isDeleting && setDeleting(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Delete {deleting?.name ?? "option"}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Customers can no longer choose it at checkout. To stop offering
              it for now, deactivate it instead.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={isDeleting}
              className="bg-destructive text-white hover:bg-destructive/90"
              onClick={(e) => {
                // Kept open until the delete lands, so a failure is seen.
                e.preventDefault();
                void handleDelete();
              }}
            >
              {isDeleting ? "Deleting…" : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
