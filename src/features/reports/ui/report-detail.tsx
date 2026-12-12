"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import PageHeader from "@/shared/ui/page-header";
import { BackButton } from "@/shared/ui/back-button";
import { useBackTarget } from "@/shared/lib/back-target";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { ExportMenu } from "@/shared/ui/export-menu";
import { Button } from "@/shared/ui/button";
import { Skeleton } from "@/shared/ui/skeleton";
import { useReportCatalogue, useReportData } from "../hooks/use-reports";
import {
  usePresetRange,
  type Preset,
} from "@/features/analytics/core/hooks/use-preset-range";
import type { DateRange } from "react-day-picker";
import {
  REPORT_GROUP_LABELS,
  reportIcon,
  reportSlug,
} from "../types/report.type";
import type { ReportFilterState } from "../types/report-data.type";
import { ReportFilterBar } from "./report-filter-bar";
import { ReportTable } from "./report-table";
import { ListLocationFilter } from "@/features/location-access/list-location-filter";

/**
 * One report, on its own page.
 *
 * A dedicated route rather than a panel or dialog so the URL is
 * shareable and bookmarkable — a finance lead who runs the same report
 * every month can link straight to it.
 */
export function ReportDetail({ reportKey }: { reportKey: string }) {
  const { data } = useReportCatalogue();
  // Most reports open on this month; a sales-rate report on the last 30
  // days. Keyed on it, so the page starts again once the catalogue says.
  const initialPreset: Preset =
    data?.reports.find((r) => reportSlug(r.key) === reportSlug(reportKey))
      ?.defaultPreset ?? "thisMonth";
  return (
    <ReportDetailBody
      key={initialPreset}
      reportKey={reportKey}
      initialPreset={initialPreset}
    />
  );
}

function ReportDetailBody({
  reportKey,
  initialPreset,
}: {
  reportKey: string;
  initialPreset: Preset;
}) {
  const { data, isLoading } = useReportCatalogue();
  // Reports are scoped to the store being viewed, not the whole company.
  // A merchant running two storefronts reads them separately, and the
  // services already accept storeId — nothing was sending it.
  const { activeStoreId, storeLocations } = useStoreScope();

  // Same preset/custom-range state the Analytics dashboard uses, so the
  // picker behaves identically in both places.
  const [preset, setPreset] = useState<Preset>(initialPreset);
  const [customRange, setCustomRange] = useState<DateRange | undefined>();
  const rangeIso = usePresetRange(preset, {
    from: customRange?.from,
    to: customRange?.to,
  });

  // The hook returns ISO strings; the picker wants Dates. Same conversion
  // the analytics dashboard does — displayFrom/To are the inclusive dates
  // to show, while from/to are the query bounds.
  const resolvedRange: DateRange = {
    from: rangeIso.displayFrom ? new Date(rangeIso.displayFrom) : undefined,
    to: rangeIso.displayTo ? new Date(rangeIso.displayTo) : undefined,
  };

  // Changing a date does not re-query — Run does. But the page opens
  // already showing this month rather than an empty table waiting to be
  // told what everyone wants first anyway, so the initial value is the
  // default range rather than null.
  const [applied, setApplied] = useState<ReportFilterState | null>({
    preset: initialPreset,
    from: rangeIso.from,
    to: rangeIso.to,
  });

  // The store is not part of the Run gesture — switching stores should
  // re-query immediately rather than leaving the previous store's
  // figures on screen until Run is pressed. Merged in here so it always
  // reflects the current scope.
  // A report that can be run for one location (Stock Valuation) starts on
  // All locations. Like the dates it applies on Run; a location from
  // another store, after switching, falls back to all.
  const [location, setLocation] = useState<string>("all");
  const inStore = (id?: string) =>
    !!id && storeLocations.some((l) => l.id === id);
  const locationValue = inStore(location) ? location : "all";

  const appliedWithStore = useMemo(
    () =>
      applied
        ? {
            ...applied,
            storeId: activeStoreId ?? undefined,
            locationId: inStore(applied.locationId)
              ? applied.locationId
              : undefined,
          }
        : null,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [applied, activeStoreId, storeLocations],
  );

  // The URL carries the hyphenated slug; registry keys are snake_case.
  // Compare on the slug so both spellings resolve to the same report.
  const report = data?.reports.find(
    (r) => reportSlug(r.key) === reportSlug(reportKey),
  );

  const reportData = useReportData(reportKey, appliedWithStore);

  // Where back goes. /reports for a merchant who came from the hub, but
  // the finance reports are also reached from a tab on Expenses by
  // merchants who have no hub at all — dropping them on a page they
  // cannot otherwise open would strand them. The referring page says
  // where it was via ?from, and useBackTarget validates it.
  const backTarget = useBackTarget({
    href: "/reports",
    label: report ? REPORT_GROUP_LABELS[report.group] : "Reports",
  });

  if (isLoading) {
    return (
      <div className="w-full">
        <Skeleton className="h-5 w-32" />
        <Skeleton className="mt-6 h-8 w-64" />
        <Skeleton className="mt-3 h-4 w-full max-w-md" />
        <Skeleton className="mt-8 h-40 w-full" />
      </div>
    );
  }

  // Covers both an unknown key and a report that exists but is not built
  // — either way there is nothing to run here.
  if (!report || report.available === false) {
    return (
      <div className="w-full">
        <BackButton href={backTarget.href} label={backTarget.label} />
        <div className="mt-10 rounded-lg border border-dashed p-10 text-center">
          <h1 className="text-lg font-medium">
            {report ? `${report.title} isn't ready yet` : "Report not found"}
          </h1>
          <p className="mx-auto mt-2 max-w-sm text-sm text-muted-foreground">
            {report
              ? "This report is on the way. Everything else in the hub is ready to run."
              : "That report doesn't exist. It may have been renamed."}
          </p>
          <Button asChild variant="outline" className="mt-6">
            <Link href={backTarget.href}>Back</Link>
          </Button>
        </div>
      </div>
    );
  }

  const byLocation = report.filters?.includes("locationId") ?? false;

  const onRun = () =>
    setApplied({
      preset,
      locationId:
        byLocation && locationValue !== "all" ? locationValue : undefined,
      // Resolved here rather than server-side: the picker already knows
      // what "last month" means, and sending explicit dates keeps the
      // backend from having to agree about it separately.
      from: rangeIso.from,
      to: rangeIso.to,
    });

  return (
    <div className="w-full">
      {/* Labelled by section rather than "Reports": the hub groups by
          section, so this names both where you came from and what you go
          back to. It replaces the eyebrow that used to sit above the
          title repeating the same word. */}
      <BackButton
        href={backTarget.href}
        label={backTarget.label}
        className="mb-2"
      />

      {/* PageHeader, as everywhere else in the admin. The description
          moves into the tooltip: already read on the hub card that led
          here, so it stays reachable without occupying a line. */}
      <PageHeader
        title={report.title}
        icon={reportIcon(report.group)({
          className: "size-6",
          "aria-hidden": true,
        })}
      >
        {/* The shared ExportMenu, as products and the other exporting
            pages use. It downloads the file directly rather than
            opening a URL, and keeps one Export control across admin. */}
        <ExportMenu
          exportPath={`/api/reports/${reportKey}/export`}
          query={{
            // Exports what is on screen, so it sends the applied
            // filters rather than whatever the bar currently shows.
            ...(applied?.from ? { from: applied.from } : {}),
            ...(applied?.to ? { to: applied.to } : {}),
            ...(applied?.preset ? { preset: applied.preset } : {}),
            ...(activeStoreId ? { storeId: activeStoreId } : {}),
            ...(appliedWithStore?.locationId
              ? { locationId: appliedWithStore.locationId }
              : {}),
          }}
          allowedFormats={["csv", "excel"]}
        />
      </PageHeader>

      <div className="mt-1">
        <ReportFilterBar
          preset={preset}
          onPresetChange={setPreset}
          customRange={customRange}
          onCustomRangeChange={setCustomRange}
          resolvedRange={resolvedRange}
          onRun={onRun}
          isRunning={reportData.isFetching}
        >
          {byLocation ? (
            <ListLocationFilter
              value={locationValue}
              onChange={setLocation}
              locations={storeLocations}
            />
          ) : null}
        </ReportFilterBar>

        {/* The report's own title block, as a printed statement carries:
            what it is, the window it covers, and what it is measured
            against. Sits above the table rather than in the page header
            because it describes this run — change the dates without
            re-running and the page header is still right while this
            would be stale.

            Centred and set on its own panel so the report reads as a
            document when exported to PDF or screenshotted into a deck,
            which is what these get used for. */}
        {reportData.data ? (
          <div className="mt-6 rounded-lg border bg-muted/30 px-6 py-7 text-center">
            <h2 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
              {report.title}
            </h2>

            <p className="mt-2 text-base font-medium text-foreground sm:text-lg">
              {reportData.data.asOf
                ? `As of ${formatReportDate(reportData.data.asOf)}`
                : reportData.data.period
                  ? `${formatReportDate(reportData.data.period.from)} — ${formatReportDate(reportData.data.period.to)}`
                  : null}
            </p>

            {/* The basis is the fine print: it explains why two reports
                over the same dates can legitimately disagree, so it is
                present but subordinate to the figures. */}
            {report.basis ? (
              <p className="mt-3 text-xs uppercase tracking-wider text-muted-foreground">
                <span className="text-muted-foreground/70">Based on</span>{" "}
                {report.basis}
              </p>
            ) : null}
          </div>
        ) : null}

        <div className="mt-4">
          <ReportTable
            data={reportData.data}
            // So a customer link can return here rather than to the
            // customer list, which is where its own back button points.
            backTo={{
              href: `/reports/${reportSlug(reportKey)}`,
              label: report.title,
            }}
            // isPending only, per DataTable's contract: passing
            // isFetching would flash a skeleton over good data on
            // every re-run.
            isLoading={reportData.isPending && Boolean(applied)}
          />
        </div>
      </div>
    </div>
  );
}

/**
 * "20 Aug 2026" — the form a printed report uses. ISO dates are precise
 * but read as machine output on a document someone hands to an auditor.
 */
function formatReportDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}
