"use client";

import Link from "next/link";
import { withBackTarget } from "@/shared/lib/back-target";
import {
  reportIcon,
  reportSlug,
  type ReportDefinition,
} from "../types/report.type";

/**
 * One report as a card.
 *
 * Shared by the reports hub and by the Expenses page, which offers the
 * finance reports to merchants who do not get the hub at all — the
 * report itself is the same page either way, so the card that opens it
 * should be too.
 */
export function ReportCard({
  report,
  backTo,
}: {
  report: ReportDefinition;
  /**
   * Where the report's own back button should return to. Omitted from
   * the hub, where /reports is already the natural parent; set by
   * Expenses so a merchant who opened Profit & Loss from there is not
   * dropped onto a reports list they cannot otherwise reach.
   */
  backTo?: { href: string; label: string };
}) {
  // A lookup into a fixed set of icon components, not a component being
  // defined here — nothing is created per render, so the identity is
  // stable and there is no state to reset.
  const Icon = reportIcon(report.group);
  // Defined but not built. Rendered as a plain div rather than a link,
  // so the roadmap stays visible without offering a page that cannot
  // run anything.
  const ready = report.available !== false;

  const inner = (
    <>
      <span
        className={`mt-0.5 shrink-0 ${
          ready ? "text-foreground" : "text-muted-foreground/50"
        }`}
      >
        {/* The rule cannot tell a lookup from a definition; see above. */}
        {/* eslint-disable-next-line react-hooks/static-components */}
        <Icon className="size-5" aria-hidden />
      </span>
      <span className="min-w-0">
        <span className="flex items-center gap-2">
          <span
            className={`text-sm font-medium ${
              ready ? "" : "text-muted-foreground/60"
            }`}
          >
            {report.title}
          </span>
          {!ready ? (
            <span className="shrink-0 rounded-full border px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
              Soon
            </span>
          ) : null}
        </span>
        <span className="mt-1 block text-xs leading-relaxed text-muted-foreground">
          {report.description}
        </span>
      </span>
    </>
  );

  if (!ready) {
    return (
      <div className="flex cursor-not-allowed gap-3 rounded-lg border border-dashed p-4">
        {inner}
      </div>
    );
  }

  const href = `/reports/${reportSlug(report.key)}`;

  return (
    <Link
      href={backTo ? withBackTarget(href, backTo.href, backTo.label) : href}
      className="flex gap-3 rounded-lg border p-4 transition-colors hover:border-foreground/30 hover:bg-muted/40"
    >
      {inner}
    </Link>
  );
}
