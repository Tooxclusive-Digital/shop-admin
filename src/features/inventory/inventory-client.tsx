"use client";

import { useState } from "react";
import PageHeader from "@/shared/ui/page-header";
import { InventoryOverview } from "./core/ui/inventory-overview";
import LedgerClient from "./movements/ui/ledger-client";
import InventoryTransferClient from "./transfer/ui/invertory-transfer-client";
import { FilterChip, FilterChips } from "@/shared/ui/filter-chips";
import { DispatchesClient } from "./dispatches/ui/dispatches-client";
import { PlanGate } from "../subscription/ui/plan-gate";
import { InventoryExportModal } from "./ui/inventory-export-modal";

type InventoryTabKey = "overview" | "movements" | "transfers" | "dispatches";

export default function InventoryClient() {
  const [tab, setTab] = useState<InventoryTabKey>("overview");

  const chips: FilterChip<InventoryTabKey>[] = [
    { value: "overview", label: "Overview" },
    { value: "movements", label: "Stock Movements" },
    { value: "transfers", label: "Transfers" },
    { value: "dispatches", label: "Dispatches" },
  ];

  return (
    <>
      <PageHeader
        title="Inventory"
        description="Track stock levels, movements, and locations."
        tooltip="Inventory shows where your stock is, how it moves, and how much is available."
      >
        <InventoryExportModal />
      </PageHeader>

      <FilterChips<InventoryTabKey>
        value={tab}
        onChange={setTab}
        chips={chips}
        wrap={false}
        scrollable
      />

      <div className="mt-4">
        {tab === "overview" && <InventoryOverview />}
        {tab === "movements" && <LedgerClient />}
        {tab === "transfers" && (
          <PlanGate feature="multiLocation">
            <InventoryTransferClient />
          </PlanGate>
        )}
        {tab === "dispatches" && (
          <PlanGate feature="dispatch">
            <DispatchesClient />
          </PlanGate>
        )}
      </div>
    </>
  );
}
