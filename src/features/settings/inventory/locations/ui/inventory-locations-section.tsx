"use client";

import { MapPin } from "lucide-react";
import { useRouter } from "next/navigation";
import { Button } from "@/shared/ui/button";
import Loading from "@/shared/ui/loading";
import { useInventoryLocations } from "../hooks/use-inventory-locations";
import { InventoryLocation } from "../types/inventory-location.type";
import PageHeader from "@/shared/ui/page-header";
import { EmptyState } from "@/shared/ui/empty-state";

import { DataTable } from "@/shared/ui/data-table";
import { inventoryLocationColumns } from "./inventory-location-columns";
import { InventoryLocationMobileRow } from "./inventory-location-mobile-row";
import { useAuthPermissions } from "@/lib/auth/use-permissions";
import { useInventoryPermissions } from "@/features/inventory/hooks/use-inventory-permissions";

export default function InventoryLocationsSection() {
  const router = useRouter();
  const { locations, isLoading, fetchError } = useInventoryLocations();
  const { permissions } = useAuthPermissions();
  const { canCreateLocation, canUpdateLocation, canDeleteLocation } =
    useInventoryPermissions(permissions);

  const openCreate = () => router.push("/settings/locations/new");
  const openEdit = (loc: InventoryLocation) =>
    router.push(`/settings/locations/${loc.id}`);

  // ─────────────────────────────────────────────
  // Loading / error / empty
  // ─────────────────────────────────────────────
  if (isLoading) return <Loading />;

  if (fetchError && locations.length === 0) {
    return (
      <p className="text-sm text-destructive">
        Failed to load locations: {fetchError}
      </p>
    );
  }

  const hasLocations = locations.length > 0;

  return (
    <section>
      <PageHeader title="Locations">
        {hasLocations && canCreateLocation ? (
          <Button onClick={openCreate}>Create location</Button>
        ) : null}
      </PageHeader>

      {!hasLocations ? (
        <EmptyState
          icon={<MapPin />}
          title="No locations yet"
          description="Create a warehouse or store location to start tracking inventory."
          primaryAction={
            canCreateLocation
              ? { label: "Create location", onClick: openCreate }
              : undefined
          }
        />
      ) : (
        <DataTable
          columns={inventoryLocationColumns(
            openEdit,
            canUpdateLocation,
            canDeleteLocation,
          )}
          data={locations}
          mobileRow={InventoryLocationMobileRow}
          onRowClick={canUpdateLocation ? openEdit : undefined}
          tableMeta={{
            onEdit: openEdit,
            canEdit: canUpdateLocation,
            canDelete: canDeleteLocation,
          }}
          filterKey="name"
          filterPlaceholder="Search locations..."
        />
      )}
    </section>
  );
}
