// features/inventory/transfer/ui/invertory-transfer-client.tsx
"use client";

import { useMemo, useState } from "react";
import { ArrowLeftRight, Inbox, Plus, Store } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { PiArrowsLeftRight, PiChartLine } from "react-icons/pi";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/shared/ui/tabs";
import { useGetMySubscription } from "@/features/subscription/hooks/use-subscriptions";
import { isEnterprisePlan } from "@/features/subscription/config/plan-tier";
import { TransferReportsTab } from "./transfer-reports-tab";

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

  // The stock reports for moving stock between locations, as a tab, as
  // on Expenses: Enterprise has them in the reports hub, everyone else
  // reaches them here. Only for people who can run stock reports. A
  // report's back button returns with ?tab=reports, to this tab.
  const searchParams = useSearchParams();
  const { data: subscription } = useGetMySubscription(session, axios);
  const showReportsTab =
    (permissions.includes("reports.read") ||
      permissions.includes("reports.inventory")) &&
    !isEnterprisePlan(subscription?.plan?.name);
  const initialTab =
    searchParams.get("tab") === "reports" ? "reports" : "transfers";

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

  const list = (
    <>
      <FilterChips value={view} onChange={setView} chips={chips} />
      <DataTable
        columns={transfersColumns}
        data={shown}
        filterKey="search"
        filterPlaceholder="Search transfers by ID, location..."
        mobileRow={InventoryTransferMobileRow}
        onRowClick={(t) => router.push(`/inventory/transfers/${t.id}`)}
      />
    </>
  );

  // Normal render
  return (
    <section className="space-y-6">
      {header}
      {showReportsTab ? (
        <Tabs defaultValue={initialTab}>
          <TabsList>
            <TabsTrigger value="transfers" className="gap-2">
              <PiArrowsLeftRight className="size-4" aria-hidden />
              Transfers
            </TabsTrigger>
            <TabsTrigger value="reports" className="gap-2">
              <PiChartLine className="size-4" aria-hidden />
              Reports
            </TabsTrigger>
          </TabsList>
          <TabsContent value="transfers" className="mt-4 space-y-6">
            {list}
          </TabsContent>
          <TabsContent value="reports" className="mt-4">
            <TransferReportsTab />
          </TabsContent>
        </Tabs>
      ) : (
        list
      )}
    </section>
  );
};

export default InventoryTransferClient;
