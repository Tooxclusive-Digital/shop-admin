"use client";

import { useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { PiCaretRight, PiChartLine } from "react-icons/pi";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { Button } from "@/shared/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";
import { withBackTarget } from "@/shared/lib/back-target";
import { useGetMySubscription } from "@/features/subscription/hooks/use-subscriptions";
import { isEnterprisePlan } from "@/features/subscription/config/plan-tier";
import { useReportCatalogue } from "../hooks/use-reports";
import {
  reportIcon,
  reportSlug,
  type ReportDefinition,
} from "../types/report.type";

/**
 * A page's own reports, behind a Reports button in its header, for plans
 * without the reports hub (Enterprise has the hub in the sidebar). The
 * button opens a short list; each report is the hub's own page, with a
 * back button that returns here. Shown only when this person can run at
 * least one of them: the catalogue holds only what they may run.
 *
 * Pass `keys` for a set list, in that order, or `group` for every report
 * in a group (a report added to it later appears without a change here).
 */
export function ReportsButton({
  keys,
  group,
  backTo,
}: {
  keys?: readonly string[];
  group?: ReportDefinition["group"];
  backTo: { href: string; label: string };
}) {
  const [open, setOpen] = useState(false);
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const { data: subscription } = useGetMySubscription(session, axios);
  const { data: catalogue } = useReportCatalogue();

  const all = (catalogue?.reports ?? []).filter((r) => r.available !== false);
  const reports = keys
    ? keys
        .map((key) => all.find((r) => r.key === key))
        .filter((r) => r !== undefined)
    : all.filter((r) => r.group === group);

  if (!subscription || isEnterprisePlan(subscription.plan?.name)) return null;
  if (reports.length === 0) return null;

  return (
    <>
      <Button variant="outline" onClick={() => setOpen(true)}>
        <PiChartLine className="size-4" aria-hidden />
        Reports
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        {/* No focus on open: Radix would ring the close button, boxed
            tight in the corner. Tab still moves through the list. */}
        <DialogContent
          className="max-w-md"
          onOpenAutoFocus={(e) => e.preventDefault()}
        >
          <DialogHeader>
            <DialogTitle>Reports</DialogTitle>
          </DialogHeader>
          <ul className="divide-y rounded-lg border">
            {reports.map((r) => (
              <li key={r.key}>
                <ReportLink report={r} backTo={backTo} />
              </li>
            ))}
          </ul>
        </DialogContent>
      </Dialog>
    </>
  );
}

function ReportLink({
  report,
  backTo,
}: {
  report: ReportDefinition;
  backTo: { href: string; label: string };
}) {
  // A lookup into a fixed set of icon components, not a component made
  // here, so its identity is stable.
  const Icon = reportIcon(report.group);
  return (
    <Link
      href={withBackTarget(
        `/reports/${reportSlug(report.key)}`,
        backTo.href,
        backTo.label,
      )}
      className="flex items-start gap-3 px-3 py-2.5 transition-colors hover:bg-muted/50"
    >
      {/* eslint-disable-next-line react-hooks/static-components */}
      <Icon
        className="mt-0.5 size-4 shrink-0 text-muted-foreground"
        aria-hidden
      />
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-medium">{report.title}</span>
        <span className="block text-xs leading-relaxed text-muted-foreground">
          {report.description}
        </span>
      </span>
      <PiCaretRight
        className="mt-0.5 size-4 shrink-0 text-muted-foreground"
        aria-hidden
      />
    </Link>
  );
}
