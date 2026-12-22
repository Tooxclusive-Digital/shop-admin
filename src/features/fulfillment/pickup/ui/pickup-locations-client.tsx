// features/pickup/components/pickup-locations-client.tsx
"use client";

import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { Button } from "@/shared/ui/button";

import type { PickupLocation } from "../types/pickup-location.type";
import { useGetPickupLocations } from "../hooks/use-pickup-locations";
import { useStoreScope } from "@/lib/providers/store-scope-provider";

import { DataTable } from "@/shared/ui/data-table";
import { pickupLocationColumns } from "./pickup-location-columns";
import { PickupLocationMobileRow } from "./pickup-location-mobile-row";
import { FilterChips } from "@/shared/ui/filter-chips";
import {
  PICKUP_FORM_HREF,
  SHIPPING_TAB_CHIPS,
  type ShippingTab,
} from "@/features/fulfillment/shipping-tabs";
import { useAuthPermissions } from "@/lib/auth/use-permissions";
import { useShippingPermissions } from "@/features/fulfillment/hooks/use-shipping-permissions";

export default function PickupLocationsClient({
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
  const { permissions } = useAuthPermissions();
  const { canCreate, canUpdate } = useShippingPermissions(permissions);

  const { data: locations = [], isLoading } = useGetPickupLocations(
    session,
    axios,
    activeStoreId,
  );

  const openCreate = () => router.push(`${PICKUP_FORM_HREF}/new`);
  const openEdit = (row: PickupLocation) =>
    router.push(`${PICKUP_FORM_HREF}/${row.id}`);

  return (
    <DataTable
      columns={pickupLocationColumns({
        onEdit: openEdit,
        canEdit: canUpdate,
      })}
      data={isLoading ? [] : locations}
      filterKey="name"
      filterPlaceholder="Search pickup locations..."
      mobileRow={PickupLocationMobileRow}
      onRowClick={canUpdate ? openEdit : undefined}
      tableMeta={{ onEdit: openEdit, canEdit: canUpdate }}
      emptyState={{
        title: "No pickup locations yet",
        description:
          "Create one and customers can collect their order from it.",
        action: canCreate ? (
          <Button size="sm" onClick={openCreate}>
            Create pickup location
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
          <Button onClick={openCreate}>Create pickup location</Button>
        ) : undefined
      }
    />
  );
}
