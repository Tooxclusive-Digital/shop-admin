"use client";

import Link from "next/link";
import { useMemo } from "react";
import { Skeleton } from "@/shared/ui/skeleton";
import { useReportCatalogue } from "../hooks/use-reports";
import {
  REPORT_GROUP_BLURBS,
  REPORT_GROUP_LABELS,
  REPORT_GROUP_ORDER,
  reportIcon,
  reportSlug,
  type ReportDefinition,
  type ReportGroup,
} from "../types/report.type";

/**
 * The reports hub: every report as a card, grouped by what it is for.
 *
 * Replaces a sidebar-plus-panel layout where selecting a report only
 * revealed a small form on the right. Cards give each report room to
 * describe itself, and each group a line of explanation, so a merchant
 * can tell what they are opening before they open it.
 */
export function ReportsHub() {
  const { data, isLoading } = useReportCatalogue();

  const grouped = useMemo(() => {
    const reports = data?.reports ?? [];
    const byGroup = new Map<ReportGroup, ReportDefinition[]>();
    for (const r of reports) {
      if (!byGroup.has(r.group)) byGroup.set(r.group, []);
      byGroup.get(r.group)!.push(r);
    }
    return REPORT_GROUP_ORDER.filter((g) => byGroup.has(g)).map((g) => ({
      group: g,
      label: REPORT_GROUP_LABELS[g],
      blurb: REPORT_GROUP_BLURBS[g],
      items: byGroup.get(g)!,
    }));
  }, [data]);

  return (
    // No padding or max-width here: the (admin) layout already applies
    // px-3 py-3 sm:px-5, so adding more inset the page twice.
    <div className="w-full">
      <header className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight">Reports</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Generate a file for any period and download it straight away.
        </p>
      </header>

      {isLoading ? (
        <div className="space-y-8">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i}>
              <Skeleton className="mb-3 h-5 w-40" />
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {Array.from({ length: 3 }).map((__, j) => (
                  <Skeleton key={j} className="h-20 w-full" />
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : grouped.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          No reports are available.
        </p>
      ) : (
        <div className="space-y-10">
          {grouped.map(({ group, label, blurb, items }) => (
            <section key={group}>
              <h2 className="text-lg font-semibold tracking-tight">{label}</h2>
              <p className="mt-0.5 text-sm text-muted-foreground">{blurb}</p>

              <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {items.map((r) => {
                  const Icon = reportIcon(r.group);
                  // Defined but not built. Rendered as a plain div rather
                  // than a link, so the roadmap stays visible without
                  // offering a page that cannot run anything.
                  const ready = r.available !== false;

                  const inner = (
                    <>
                      <span
                        className={`mt-0.5 shrink-0 ${
                          ready ? "text-foreground" : "text-muted-foreground/50"
                        }`}
                      >
                        <Icon className="size-5" aria-hidden />
                      </span>
                      <span className="min-w-0">
                        <span className="flex items-center gap-2">
                          <span
                            className={`text-sm font-medium ${
                              ready ? "" : "text-muted-foreground/60"
                            }`}
                          >
                            {r.title}
                          </span>
                          {!ready ? (
                            <span className="shrink-0 rounded-full border px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                              Soon
                            </span>
                          ) : null}
                        </span>
                        <span className="mt-1 block text-xs leading-relaxed text-muted-foreground">
                          {r.description}
                        </span>
                      </span>
                    </>
                  );

                  return ready ? (
                    <Link
                      key={r.key}
                      href={`/reports/${reportSlug(r.key)}`}
                      className="flex gap-3 rounded-lg border p-4 transition-colors hover:border-foreground/30 hover:bg-muted/40"
                    >
                      {inner}
                    </Link>
                  ) : (
                    <div
                      key={r.key}
                      className="flex cursor-not-allowed gap-3 rounded-lg border border-dashed p-4"
                    >
                      {inner}
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
