"use client";

import { ArrowLeftRight, Store } from "lucide-react";
import { useMemo, useState } from "react";
import { useSession } from "next-auth/react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import Loading from "@/shared/ui/loading";
import { EmptyState } from "@/shared/ui/empty-state";
import { Input } from "@/shared/ui/input";
import { useDebounceCallback } from "@/shared/hooks/use-debounce";
import { DataTable } from "@/shared/ui/data-table";

import { LedgerQueryParams, useGetLedger } from "../hooks/use-ledger";
import type { LedgerTab } from "../constants/ledger-tabs";
import { ledgerColumns } from "./ledger-columns";

import { FilterChips, type FilterChip } from "@/shared/ui/filter-chips";
import { LedgerMobileRow } from "./ledger-mobile-row";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { PiChartLine, PiListBullets } from "react-icons/pi";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/shared/ui/tabs";
import { useReportsTab } from "@/features/reports/hooks/use-reports-tab";
import { ReportShortcuts } from "@/features/reports/ui/report-shortcuts";

// Where stock went, what was lost, what sold without stock, and how long
// what's left will last.
const REPORT_KEYS = [
  "stock_period",
  "stock_losses",
  "oversold_stock",
  "stock_cover",
];

/**
 * Stock Movements, with a Reports tab for plans without the reports hub
 * (useReportsTab), as on Transfers.
 */
export default function LedgerClient() {
  const reportsTab = useReportsTab();
  if (!reportsTab.show) return <LedgerMovements spacing="mt-10" />;

  return (
    <Tabs
      defaultValue={reportsTab.startOnReports ? "reports" : "movements"}
      className="mt-10"
    >
      <TabsList>
        <TabsTrigger value="movements" className="gap-2">
          <PiListBullets className="size-4" aria-hidden />
          Movements
        </TabsTrigger>
        <TabsTrigger value="reports" className="gap-2">
          <PiChartLine className="size-4" aria-hidden />
          Reports
        </TabsTrigger>
      </TabsList>
      <TabsContent value="movements">
        <LedgerMovements spacing="mt-4" />
      </TabsContent>
      <TabsContent value="reports" className="mt-4">
        <ReportShortcuts
          keys={REPORT_KEYS}
          backTo={{
            href: "/inventory/movements?tab=reports",
            label: "Stock Movements",
          }}
        />
      </TabsContent>
    </Tabs>
  );
}

/** The movements list. `spacing` is its gap above: less under the tabs. */
function LedgerMovements({ spacing }: { spacing: "mt-4" | "mt-10" }) {
  const { data: session, status: authStatus } = useSession();
  const axios = useAxiosAuth();
  const { activeStoreId } = useStoreScope();

  const [tab, setTab] = useState<LedgerTab>("deductions");
  const [q, setQ] = useState("");
  const [qInput, setQInput] = useState("");

  const { debounced } = useDebounceCallback((v: string) => setQ(v), 400);

  const params = useMemo(
    (): LedgerQueryParams => ({
      limit: 500,
      offset: 0,
      tab,
      q: q.trim() || undefined,
      storeId: activeStoreId || undefined,
    }),
    [tab, q, activeStoreId],
  );

  const { data, isLoading } = useGetLedger(session, axios, params);

  if (authStatus === "loading" || (isLoading && activeStoreId)) return <Loading />;

  if (!activeStoreId) {
    return (
      <section className={`space-y-4 ${spacing}`}>
        <EmptyState
          icon={<Store />}
          title="Select a store"
          description="Choose a store to view its stock movements."
        />
      </section>
    );
  }

  const rows = data?.rows ?? [];

  const chips: FilterChip<LedgerTab>[] = [
    { value: "deductions", label: "Deductions" },
    { value: "reservations", label: "Reservations" },
    { value: "releases", label: "Releases" },
    { value: "transfers", label: "Transfers" },
    { value: "adjustments", label: "Adjustments" },
    { value: "all", label: "All" },
  ];

  const emptyDescription = () => {
    if (q.trim()) return "Try a different search term.";
    if (tab === "transfers") return "Completed transfers will appear here.";
    if (tab === "adjustments")
      return "Manual stock adjustments will appear here.";
    return "Once orders reserve or deduct stock, movements will appear here.";
  };

  if ((tab === "all" || tab === "deductions") && !q.trim() && rows.length === 0) {
    return (
      <section className={`space-y-4 ${spacing}`}>
        <EmptyState
          icon={<ArrowLeftRight />}
          title="No stock movements yet"
          description="Every reservation, deduction, transfer, and manual adjustment to your inventory gets logged here, so you can trace exactly where your stock went."
        />
      </section>
    );
  }

  return (
    <section className={`space-y-4 ${spacing}`}>
      <DataTable
        columns={ledgerColumns()}
        data={rows}
        showSearch={false}
        mobileRow={LedgerMobileRow}
        toolbarClassName="pb-8"
        emptyState={{
          title: q.trim() ? "No results" : "No ledger movements",
          description: emptyDescription(),
        }}
        toolbarLeft={
          <FilterChips<LedgerTab>
            value={tab}
            onChange={setTab}
            chips={chips}
            wrap={false}
            scrollable
          />
        }
        toolbarRight={
          <Input
            value={qInput}
            onChange={(e) => {
              const value = e.target.value;
              setQInput(value);
              debounced(value);
            }}
            placeholder="Search note or meta..."
            className="w-full sm:w-72"
          />
        }
      />
    </section>
  );
}
