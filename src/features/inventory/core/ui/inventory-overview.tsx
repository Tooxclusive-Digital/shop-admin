/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import Loading from "@/shared/ui/loading";
import { DataTable } from "@/shared/ui/data-table";
import { Tabs, TabsList, TabsTrigger } from "@/shared/ui/tabs";
import {
  useGetInventoryOverview,
  useGetStoreLocations,
} from "../hooks/use-inventory";
import { AdjustInventoryModal } from "./adjust-inventory-modal";
import { inventoryColumns } from "./inventory-columns";
import type {
  InventoryGroupRow,
  InventoryOverviewQuery,
  InventoryOverviewRow,
} from "../types/inventory.type";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { ClipboardCheck } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { EmptyState } from "@/shared/ui/empty-state";
import { FaStore, FaWarehouse } from "react-icons/fa";

import { FilterChips, type FilterChip } from "@/shared/ui/filter-chips";
import { InventoryMobileRow } from "./inventory-mobile-row";
import { usePersonLocations } from "@/features/location-access/use-person-locations";
import { sortActiveLocations } from "../lib/sort-locations";
import { useAuthPermissions } from "@/lib/auth/use-permissions";
import { useInventoryPermissions } from "@/features/inventory/hooks/use-inventory-permissions";

export function InventoryOverview() {
  const { data: session, status: authStatus } = useSession();
  const axios = useAxiosAuth();
  const { activeStoreId } = useStoreScope();
  const router = useRouter();

  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [locationId, setLocationId] = useState<string | null>(null);
  // The variant whose row was clicked, to change its stock.
  const [adjusting, setAdjusting] = useState<InventoryOverviewRow | null>(null);

  // 1) Fetch locations for active store
  const { data: locations = [], isLoading: locationsLoading } =
    useGetStoreLocations(activeStoreId, session, axios);

  // 2) Sort locations: warehouse → primary → name
  const locationTabs = useMemo(
    () => sortActiveLocations(locations),
    [locations],
  );

  // 3) Every tab stays visible (stock is visible everywhere), but the page
  // opens where the person is working, and they adjust stock only at
  // their own locations (docs/location-access/plan.md).
  const { mine: myLocations, preferredId } = usePersonLocations(
    locationTabs,
    (l) => l.locationId,
  );
  const tabsValue =
    locationTabs.find((l) => l.locationId === locationId)?.locationId ??
    preferredId ??
    locationTabs[0]?.locationId ??
    "";
  const { permissions } = useAuthPermissions();
  const { canAdjust: mayAdjust } = useInventoryPermissions(permissions);
  const canAdjust =
    mayAdjust && myLocations.some((l) => l.locationId === tabsValue);

  // 4) Inventory overview query
  const query = useMemo<InventoryOverviewQuery | null>(() => {
    if (!activeStoreId) return null;

    return {
      locationId: tabsValue || undefined,
      limit: 1000,
      offset: 0,
      storeId: activeStoreId!,
    };
  }, [tabsValue, activeStoreId]);

  const { data: rows = [] } = useGetInventoryOverview(query, session, axios);

  // 5) Group variants by product
  const groupedRows = useMemo<InventoryGroupRow[]>(() => {
    const map = new Map<string, InventoryGroupRow>();

    for (const r of rows) {
      const key = r.productName ?? "Unknown product";

      const g: InventoryGroupRow = map.get(key) ?? {
        productId: r.productId,
        productName: key,
        inStock: 0,
        committed: 0,
        onHand: 0,
        lowStock: false,
        notStocked: true,
        children: [],
      };

      g.inStock += Number(r.inStock ?? 0);
      g.committed += Number(r.committed ?? 0);
      g.onHand += Number(r.onHand ?? 0);
      g.lowStock = g.lowStock || Boolean(r.lowStock);
      g.notStocked = g.notStocked && Boolean(r.notStocked);
      g.children.push(r);

      map.set(key, g);
    }

    for (const g of map.values()) {
      g.children.sort((a, b) =>
        (a.variantTitle ?? "").localeCompare(b.variantTitle ?? ""),
      );
    }

    return Array.from(map.values()).sort((a, b) =>
      a.productName.localeCompare(b.productName),
    );
  }, [rows]);

  const toggleExpanded = (productId: string) => {
    setExpanded((prev) => ({ ...prev, [productId]: !prev[productId] }));
  };
  const tableRows = useMemo(() => {
    const out: Array<any> = [];
    for (const g of groupedRows) {
      out.push(g);
      if (expanded[g.productId]) out.push(...g.children);
    }
    return out;
  }, [groupedRows, expanded]);

  // Mobile location chips
  const locationChips = useMemo<FilterChip<string>[]>(
    () =>
      locationTabs.map((l) => ({
        value: l.locationId,
        label: l.name,
      })),
    [locationTabs],
  );

  // Loading / top-level empty states
  if (authStatus === "loading" || locationsLoading) return <Loading />;

  // No store selected
  if (!activeStoreId && locations.length === 0) {
    return (
      <EmptyState
        icon={<FaStore />}
        title="No store selected"
        description="Select or create a store to view inventory."
        secondaryAction={{
          label: "Manage stores",
          href: "/settings/stores",
        }}
      />
    );
  }

  // No locations exist at all
  if (locations.length === 0) {
    return (
      <EmptyState
        icon={<FaWarehouse />}
        title="No locations yet"
        description="Create a warehouse or store location to start tracking inventory."
        primaryAction={{
          label: "Create location",
          href: "/settings/locations/new",
        }}
      />
    );
  }

  // Locations exist but none active
  if (locationTabs.length === 0) {
    return (
      <EmptyState
        icon={<FaWarehouse />}
        title="No active locations"
        description="You have locations, but none are active. Activate one to view inventory."
        primaryAction={{ label: "Manage locations", href: "/locations" }}
      />
    );
  }

  // Render
  return (
    <section className="space-y-4">
      <Tabs value={tabsValue} onValueChange={setLocationId}>
        <DataTable
          columns={inventoryColumns(
            tabsValue,
            activeStoreId || undefined,
            expanded,
            toggleExpanded,
            canAdjust,
          )}
          data={tableRows}
          filterKey="productName"
          filterPlaceholder="Search by name, SKU or barcode..."
          mobileRow={InventoryMobileRow}
          onRowClick={(r) =>
            "children" in r ? toggleExpanded(r.productId) : setAdjusting(r)
          }
          canClickRow={(r) => "children" in r || canAdjust}
          emptyState={{
            title: "No inventory at this location",
            description:
              "Products with stock tracked at this location will appear here. Add products or transfer stock in to get started.",
          }}
          tableMeta={{
            locationId: tabsValue,
            canAdjust,
            storeId: activeStoreId || undefined,
            expanded,
            toggleExpanded,
          }}
          toolbarLeft={
            <>
              {/* ✅ Mobile: location chips */}
              <FilterChips<string>
                value={tabsValue}
                onChange={(v) => setLocationId(v)}
                chips={locationChips}
                wrap={false}
                scrollable
              />
            </>
          }
          toolbarRight={
            // Stock counts live here rather than in the sidebar (Transfers
            // has its own page). Opens the counts, with this tab's
            // location chosen for a new one.
            <Button
              onClick={() =>
                router.push(
                  tabsValue
                    ? `/inventory/counts?location=${encodeURIComponent(tabsValue)}`
                    : "/inventory/counts",
                )
              }
            >
              <ClipboardCheck className="mr-2" size={16} />
              Stock count
            </Button>
          }
        />
      </Tabs>

      {adjusting && (
        <AdjustInventoryModal
          open
          onClose={() => setAdjusting(null)}
          productVariantId={adjusting.variantId}
          locationId={tabsValue}
          productName={adjusting.productName}
          variantTitle={adjusting.variantTitle}
          sku={adjusting.sku}
          currentOnHand={adjusting.onHand}
        />
      )}
    </section>
  );
}
