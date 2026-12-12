"use client";

import { useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ClipboardCheck, Plus, Store } from "lucide-react";
import { PiChartLine, PiCheckSquareOffset } from "react-icons/pi";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useAuthPermissions } from "@/lib/auth/use-permissions";
import { useInventoryPermissions } from "../../hooks/use-inventory-permissions";
import { Button } from "@/shared/ui/button";
import PageHeader from "@/shared/ui/page-header";
import { BackButton } from "@/shared/ui/back-button";
import { DataTable } from "@/shared/ui/data-table";
import Loading from "@/shared/ui/loading";
import { EmptyState } from "@/shared/ui/empty-state";
import { FilterChips, type FilterChip } from "@/shared/ui/filter-chips";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/shared/ui/tabs";
import { useReportsTab } from "@/features/reports/hooks/use-reports-tab";
import { ReportShortcuts } from "@/features/reports/ui/report-shortcuts";
import { useStockCounts } from "../hooks/use-stock-counts";
import type { StockCountStatus } from "../types/stock-count.type";
import { stockCountColumns } from "./stock-count-columns";
import { StockCountMobileRow } from "./stock-count-mobile-row";
import { NewCountModal } from "./new-count-modal";

type View = "all" | StockCountStatus;

/** What a count found, then where stock went missing overall. */
const REPORT_KEYS = ["stock_count_variance", "stock_losses"];

/**
 * Stock counts at the store's locations: the ones still being taken, and
 * what applied ones found. Starting a count opens it as its own page.
 * Reached from the Inventory page's Stock count button, not the sidebar.
 */
export function StockCountsClient() {
  const router = useRouter();
  // The Inventory page's Stock count button passes the location it was
  // showing, for a new count.
  const fromLocation = useSearchParams().get("location");
  const axios = useAxiosAuth();
  const { permissions, session, status: authStatus } = useAuthPermissions();
  const { canAdjust } = useInventoryPermissions(permissions);
  const { activeStoreId } = useStoreScope();
  const [view, setView] = useState<View>("all");
  const [starting, setStarting] = useState(false);

  const reportsTab = useReportsTab();
  const initialTab = reportsTab.startOnReports ? "reports" : "counts";

  const { data: counts = [], isLoading } = useStockCounts(
    activeStoreId,
    session,
    axios,
  );

  const chips = useMemo<FilterChip<View>[]>(() => {
    const count = (s: StockCountStatus) =>
      counts.filter((c) => c.status === s).length;
    return [
      { value: "all", label: "All" },
      { value: "open", label: "In progress", count: count("open") },
      { value: "completed", label: "Applied", count: count("completed") },
      { value: "cancelled", label: "Cancelled", count: count("cancelled") },
    ];
  }, [counts]);
  const shown =
    view === "all" ? counts : counts.filter((c) => c.status === view);

  const canStart = canAdjust && !!activeStoreId;
  const header = (
    <>
      <BackButton href="/inventory" label="Back to inventory" />
      <PageHeader title="Stock Counts">
        {canStart && (
          <Button onClick={() => setStarting(true)}>
            <Plus className="w-4 h-4 mr-2" />
            New count
          </Button>
        )}
      </PageHeader>
    </>
  );
  const modal = starting ? (
    <NewCountModal
      open
      onClose={() => setStarting(false)}
      initialLocationId={fromLocation}
    />
  ) : null;

  if (authStatus === "loading" || isLoading) {
    return (
      <>
        {header}
        <Loading />
      </>
    );
  }

  if (!activeStoreId) {
    return (
      <>
        {header}
        <EmptyState
          icon={<Store />}
          title="No store selected"
          description="Select or create a store to count its stock."
          secondaryAction={{ label: "Manage stores", href: "/settings/stores" }}
        />
      </>
    );
  }

  const list =
    counts.length === 0 ? (
      <EmptyState
        icon={<ClipboardCheck />}
        title="No stock counts yet"
        description="Count what's on the shelves at a location, then apply it: stock is corrected to the count, and each difference is recorded."
        primaryAction={
          canStart
            ? { label: "New count", onClick: () => setStarting(true) }
            : undefined
        }
      />
    ) : (
      <>
        <FilterChips value={view} onChange={setView} chips={chips} />
        <DataTable
          columns={stockCountColumns}
          data={shown}
          filterKey="search"
          filterPlaceholder="Search counts by number, location, person..."
          mobileRow={StockCountMobileRow}
          onRowClick={(c) => router.push(`/inventory/counts/${c.id}`)}
        />
      </>
    );

  return (
    <section className="space-y-6">
      {header}
      {reportsTab.show ? (
        <Tabs defaultValue={initialTab}>
          <TabsList>
            <TabsTrigger value="counts" className="gap-2">
              <PiCheckSquareOffset className="size-4" aria-hidden />
              Counts
            </TabsTrigger>
            <TabsTrigger value="reports" className="gap-2">
              <PiChartLine className="size-4" aria-hidden />
              Reports
            </TabsTrigger>
          </TabsList>
          <TabsContent value="counts" className="mt-4 space-y-6">
            {list}
          </TabsContent>
          <TabsContent value="reports" className="mt-4">
            <ReportShortcuts
              keys={REPORT_KEYS}
              backTo={{
                href: "/inventory/counts?tab=reports",
                label: "Stock Counts",
              }}
            />
          </TabsContent>
        </Tabs>
      ) : (
        list
      )}
      {modal}
    </section>
  );
}
