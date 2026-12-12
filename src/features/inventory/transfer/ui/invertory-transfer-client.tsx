// features/inventory/transfer/ui/invertory-transfer-client.tsx
"use client";

import { useMemo, useState } from "react";
import { ArrowLeftRight, Inbox, Plus, Store } from "lucide-react";
import { useRouter } from "next/navigation";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { useListTransfers } from "../hooks/use-transfers-list";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useAuthPermissions } from "@/lib/auth/use-permissions";
import { useInventoryPermissions } from "../../hooks/use-inventory-permissions";
import { Button } from "@/shared/ui/button";
import PageHeader from "@/shared/ui/page-header";
import { DataTable } from "@/shared/ui/data-table";
import { transfersColumns } from "./invertory-transfer-column";
import Loading from "@/shared/ui/loading";
import { EmptyState } from "@/shared/ui/empty-state";
import { InventoryTransferMobileRow } from "./inventory-transfer-mobile-row";
import { FilterChips, type FilterChip } from "@/shared/ui/filter-chips";
import type { TransferListItem } from "../types/transfer.type";
import { ReportsButton } from "@/features/reports/ui/reports-button";

/**
 * The stock reports for moving stock between locations, in the order
 * someone checking on transfers reads them: what's on the road, how
 * transfers went, where stock went overall, then what to move next (each
 * suggestion opens a transfer filled in with it).
 */
const TRANSFER_REPORTS = [
  "stock_in_transit",
  "transfer_summary",
  "stock_period",
  "stock_rebalance",
];

const NEW_TRANSFER_HREF = "/inventory/transfers/new";
const REQUEST_HREF = "/inventory/transfers/request";

type View = "all" | "requests" | "incoming" | "outgoing" | "in_transit";

const MOVING = ["in_transit", "partially_received"];

/**
 * The list's views. Incoming and outgoing are this person's: transfers on
 * their way to, or still to leave, the locations they work at (every
 * location for owners and managers).
 */
function inView(
  view: View,
  t: TransferListItem,
  worksAt: (id: string) => boolean,
) {
  switch (view) {
    case "requests":
      return t.status === "requested";
    case "incoming":
      return MOVING.includes(t.status) && worksAt(t.toLocationId);
    case "outgoing":
      return (
        ["requested", "pending"].includes(t.status) && worksAt(t.fromLocationId)
      );
    case "in_transit":
      return MOVING.includes(t.status);
    default:
      return true;
  }
}

const InventoryTransferClient = () => {
  const router = useRouter();
  const axios = useAxiosAuth();
  const { permissions, session, status: authStatus } = useAuthPermissions();
  const { canCreateTransfer, canRequestTransfer } =
    useInventoryPermissions(permissions);
  const { activeStoreId, allLocations, storeLocations } = useStoreScope();
  const [view, setView] = useState<View>("all");

  const { data: transfers = [], isLoading } = useListTransfers(
    activeStoreId,
    session,
    axios,
  );

  const canCreate = canCreateTransfer && !!activeStoreId;
  const canRequest = canRequestTransfer && !!activeStoreId;

  const worksAt = (id: string) =>
    allLocations || storeLocations.some((l) => l.id === id);
  const shown = transfers.filter((t) => inView(view, t, worksAt));
  const chips = useMemo<FilterChip<View>[]>(() => {
    const at = (id: string) =>
      allLocations || storeLocations.some((l) => l.id === id);
    const count = (v: View) => transfers.filter((t) => inView(v, t, at)).length;
    return [
      { value: "all", label: "All" },
      { value: "requests", label: "Requests", count: count("requests") },
      { value: "incoming", label: "Incoming", count: count("incoming") },
      { value: "outgoing", label: "Outgoing", count: count("outgoing") },
      { value: "in_transit", label: "In transit", count: count("in_transit") },
    ];
  }, [transfers, allLocations, storeLocations]);

  const header = (
    <PageHeader title="Transfers">
      <ReportsButton
        keys={TRANSFER_REPORTS}
        backTo={{ href: "/inventory/transfers", label: "Transfers" }}
      />
      {canRequest && (
        <Button
          variant={canCreate ? "outline" : "default"}
          onClick={() => router.push(REQUEST_HREF)}
        >
          <Inbox className="w-4 h-4 mr-2" />
          Request stock
        </Button>
      )}
      {canCreate && (
        <Button onClick={() => router.push(NEW_TRANSFER_HREF)}>
          <Plus className="w-4 h-4 mr-2" />
          Create transfer
        </Button>
      )}
    </PageHeader>
  );

  // Loading
  if (authStatus === "loading" || isLoading) {
    return (
      <>
        {header}
        <Loading />
      </>
    );
  }

  // No store selected
  if (!activeStoreId) {
    return (
      <>
        {header}
        <EmptyState
          icon={<Store />}
          title="No store selected"
          description="Select or create a store to view inventory transfers."
          secondaryAction={{
            label: "Manage stores",
            href: "/settings/stores",
          }}
        />
      </>
    );
  }

  // No transfers yet
  if (transfers.length === 0) {
    return (
      <section className="space-y-6">
        {header}
        <EmptyState
          icon={<ArrowLeftRight />}
          title="No transfers yet"
          description="Inventory transfers between locations will appear here."
          primaryAction={
            canCreate
              ? { label: "Create transfer", href: NEW_TRANSFER_HREF }
              : undefined
          }
          secondaryAction={{
            label: "Manage inventory",
            href: "/inventory",
          }}
        />
      </section>
    );
  }

  // 20px more room under the header buttons, so the chips and search
  // don't sit tight against them.
  const list = (
    <div className="pt-5">
      <DataTable
        columns={transfersColumns}
        data={shown}
        filterKey="search"
        filterPlaceholder="Search transfers by ID, location..."
        mobileRow={InventoryTransferMobileRow}
        onRowClick={(t) => router.push(`/inventory/transfers/${t.id}`)}
        toolbarLeft={
          <FilterChips
            value={view}
            onChange={setView}
            chips={chips}
            scrollable
          />
        }
      />
    </div>
  );

  // Normal render
  return (
    <section className="space-y-6">
      {header}
      {list}
    </section>
  );
};

export default InventoryTransferClient;
