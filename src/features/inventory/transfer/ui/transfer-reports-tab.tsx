"use client";

import { ReportShortcuts } from "@/features/reports/ui/report-shortcuts";

/**
 * The stock reports a business moving stock between locations needs, on
 * the Transfers page, for merchants who don't get the reports hub. In the
 * order someone checking on transfers reads them: what's on the road, how
 * transfers went, where stock went overall, then what to move next (each
 * suggestion opens a transfer filled in with it).
 */
const KEYS = [
  "stock_in_transit",
  "transfer_summary",
  "stock_period",
  "stock_rebalance",
];

export function TransferReportsTab() {
  return (
    <ReportShortcuts
      keys={KEYS}
      backTo={{ href: "/inventory/transfers?tab=reports", label: "Transfers" }}
    />
  );
}
