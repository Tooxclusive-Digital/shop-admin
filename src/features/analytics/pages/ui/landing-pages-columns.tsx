// src/features/analytics/overview/ui/landing-pages-columns.tsx
"use client";

import type { ColumnDef } from "@tanstack/react-table";
import type { LandingPageRow } from "../../core/types/dashboard-analytics.type";
import { displayPath } from "../../core/libs/page-label";

function fmtInt(n: number) {
  return new Intl.NumberFormat().format(Math.round(n));
}

export const landingPagesColumns: ColumnDef<LandingPageRow>[] = [
  {
    accessorKey: "title",
    header: "Landing page",
    cell: ({ row }) => {
      const r = row.original;
      const title = r.title?.trim() ? r.title : displayPath(r.path);

      return (
        <div className="max-w-sm min-w-0 space-y-1">
          <div className="truncate font-medium" title={title}>
            {title}
          </div>
          <div
            className="truncate text-xs text-muted-foreground"
            title={r.path}
          >
            {displayPath(r.path)}
          </div>
        </div>
      );
    },
  },
  {
    accessorKey: "visits",
    header: () => <div className="text-right">Visits</div>,
    cell: ({ row }) => (
      <div className="text-right">{fmtInt(row.original.visits ?? 0)}</div>
    ),
  },
];
