// src/features/analytics/overview/ui/top-pages-mobile-row.tsx
"use client";

import type { DataTableMobileRowProps } from "@/shared/ui/data-table";
import { facts, MobileListRow } from "@/shared/ui/mobile-list-row";
import type { TopPageRow } from "../../core/types/dashboard-analytics.type";
import { displayPath } from "../../core/libs/page-label";

function fmtInt(n: number) {
  return new Intl.NumberFormat().format(Math.round(n));
}

export function TopPagesMobileRow({
  row,
  onRowClick,
}: DataTableMobileRowProps<TopPageRow>) {
  const r = row.original;
  const title = r.title?.trim() ? r.title : displayPath(r.path);

  return (
    <MobileListRow
      onClick={onRowClick && (() => onRowClick(r))}
      title={title}
      lines={[facts(displayPath(r.path), `${fmtInt(r.visits ?? 0)} visits`)]}
      amount={
        <>
          {fmtInt(r.pageViews ?? 0)}{" "}
          <span className="text-[13px] font-normal text-muted-foreground">
            views
          </span>
        </>
      }
    />
  );
}
