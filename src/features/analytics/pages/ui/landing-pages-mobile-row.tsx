// src/features/analytics/overview/ui/landing-pages-mobile-row.tsx
"use client";

import type { DataTableMobileRowProps } from "@/shared/ui/data-table";
import { MobileListRow } from "@/shared/ui/mobile-list-row";
import type { LandingPageRow } from "../../core/types/dashboard-analytics.type";
import { displayPath } from "../../core/libs/page-label";

function fmtInt(n: number) {
  return new Intl.NumberFormat().format(Math.round(n));
}

export function LandingPagesMobileRow({
  row,
  onRowClick,
}: DataTableMobileRowProps<LandingPageRow>) {
  const r = row.original;
  const title = r.title?.trim() ? r.title : displayPath(r.path);

  return (
    <MobileListRow
      onClick={onRowClick && (() => onRowClick(r))}
      title={title}
      lines={[displayPath(r.path)]}
      amount={
        <>
          {fmtInt(r.visits ?? 0)}{" "}
          <span className="text-[13px] font-normal text-muted-foreground">
            visits
          </span>
        </>
      }
    />
  );
}
