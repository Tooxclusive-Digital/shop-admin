"use client";

import { ROW_LINK } from "@/shared/config/link-styles";
import Link from "next/link";
import type { ColumnDef } from "@tanstack/react-table";
import { cn } from "@/lib/utils";
import { Checkbox } from "@/shared/ui/checkbox";
import type { DataTableMobileRowProps } from "@/shared/ui/data-table";
import { MobileListRow } from "@/shared/ui/mobile-list-row";
import { SortableHeader } from "@/shared/ui/sortable-header";
import { useFormatMoney } from "@/shared/utils/format-money";
import { SOURCE_LABELS } from "../config/pipeline-labels";
import type { DealCard, Stage } from "../types/pipeline.type";
import {
  daysBetween,
  daysSince,
  followUpState,
  formatShortDay,
  lagosToday,
} from "../utils/follow-up-dates";
import { DealMenu, type DealActions } from "./deal-actions";
import { initials } from "./deal-card";

/** A needed-by date this close is flagged, as on the cards. */
const NEEDED_BY_WARNING_DAYS = 7;

export type DealColumnsContext = {
  stageById: Map<string, Stage>;
  colors: Map<string, string>;
  money: (minor: number, currency?: string) => string;
  /** Ticking for bulk actions; off for archived deals. */
  selectable: boolean;
  /** The "⋯" menu, for people who can change deals. */
  actions?: DealActions;
  archived: boolean;
};

/**
 * The list's columns. Their ids are the server's sort keys, so a sort by
 * a heading covers every page, not only the one loaded.
 */
export function dealColumns(ctx: DealColumnsContext): ColumnDef<DealCard>[] {
  const today = lagosToday();
  const columns: ColumnDef<DealCard>[] = [];

  if (ctx.selectable) {
    columns.push({
      id: "select",
      enableSorting: false,
      header: ({ table }) => (
        <Checkbox
          aria-label="Select every deal on this page"
          checked={
            table.getIsAllPageRowsSelected()
              ? true
              : table.getIsSomePageRowsSelected()
                ? "indeterminate"
                : false
          }
          onCheckedChange={(v) => table.toggleAllPageRowsSelected(!!v)}
          className="rounded-[4px]"
        />
      ),
      cell: ({ row }) => (
        // The row opens the deal; ticking it mustn't.
        <div onClick={(e) => e.stopPropagation()}>
          <Checkbox
            aria-label={`Select ${row.original.customer.name}`}
            checked={row.getIsSelected()}
            onCheckedChange={(v) => row.toggleSelected(!!v)}
            className="rounded-[4px]"
          />
        </div>
      ),
    });
  }

  columns.push(
    {
      id: "customer",
      accessorFn: (d) => d.customer.name,
      header: ({ column }) => <SortableHeader column={column} title="Deal" />,
      cell: ({ row }) => {
        const d = row.original;
        return (
          <div className="max-w-[240px]">
            <Link
              href={`/sales/pipeline/${d.id}`}
              onClick={(e) => e.stopPropagation()}
              className={`block truncate ${ROW_LINK}`}
            >
              {d.customer.name}
            </Link>
            <div className="truncate text-[14px] font-normal text-muted-foreground">
              {d.title}
            </div>
          </div>
        );
      },
    },
    {
      id: "stage",
      accessorFn: (d) => ctx.stageById.get(d.stageId)?.position ?? 0,
      header: ({ column }) => <SortableHeader column={column} title="Stage" />,
      cell: ({ row }) => {
        const stage = ctx.stageById.get(row.original.stageId);
        if (!stage) return "—";
        return (
          <span className="inline-flex items-center gap-2">
            <span
              aria-hidden
              className={cn(
                "size-2 shrink-0 rounded-full",
                ctx.colors.get(stage.id),
              )}
            />
            {stage.name}
          </span>
        );
      },
    },
    {
      id: "value",
      accessorFn: (d) => d.valueMinor,
      header: ({ column }) => (
        <div className="flex justify-end">
          <SortableHeader column={column} title="Value" />
        </div>
      ),
      cell: ({ row }) => (
        <div className="text-right tabular-nums">
          {ctx.money(row.original.valueMinor, row.original.currency)}
        </div>
      ),
    },
    {
      id: "owner",
      accessorFn: (d) => d.owner?.name ?? "",
      header: ({ column }) => <SortableHeader column={column} title="Owner" />,
      cell: ({ row }) => {
        const owner = row.original.owner;
        return owner ? (
          <span className="inline-flex items-center gap-2">
            <span className="inline-flex size-[22px] items-center justify-center rounded-full bg-secondary text-[11px] font-semibold">
              {initials(owner.name)}
            </span>
            {owner.name}
          </span>
        ) : (
          <span className="text-muted-foreground">Nobody yet</span>
        );
      },
    },
    {
      id: "next_follow_up",
      accessorFn: (d) => d.nextFollowUpAt ?? "",
      header: ({ column }) => (
        <SortableHeader column={column} title="Next follow-up" />
      ),
      cell: ({ row }) => (
        <div className="max-w-[150px] 2xl:max-w-[220px]">
          <FollowUpCell deal={row.original} today={today} />
          {row.original.nextStep && (
            <div
              title={row.original.nextStep}
              className="truncate text-[14px] font-normal text-muted-foreground"
            >
              {row.original.nextStep}
            </div>
          )}
        </div>
      ),
    },
    {
      id: "needed_by",
      accessorFn: (d) => d.neededBy ?? "",
      header: ({ column }) => (
        <SortableHeader column={column} title="Needed by" />
      ),
      cell: ({ row }) => {
        const d = row.original;
        if (!d.neededBy)
          return <span className="text-muted-foreground">—</span>;
        const stage = ctx.stageById.get(d.stageId);
        const inDays = daysBetween(today, d.neededBy);
        const soon =
          !stage?.followUpOnNeededBy &&
          (stage?.type === "open" || stage?.type === "on_hold") &&
          inDays >= 0 &&
          inDays <= NEEDED_BY_WARNING_DAYS;
        return (
          <span
            className={
              soon ? "font-semibold text-amber-700 dark:text-amber-400" : ""
            }
          >
            {formatShortDay(d.neededBy, today)}
          </span>
        );
      },
    },
    {
      id: "source",
      accessorFn: (d) => d.source,
      header: ({ column }) => <SortableHeader column={column} title="Source" />,
      cell: ({ row }) => (
        <span className="font-normal text-muted-foreground">
          {SOURCE_LABELS[row.original.source] ?? row.original.source}
        </span>
      ),
    },
    {
      id: "in_stage",
      accessorFn: (d) => d.stageEnteredAt,
      header: ({ column }) => (
        <div className="flex justify-end">
          <SortableHeader column={column} title="In stage" />
        </div>
      ),
      cell: ({ row }) => {
        const n = daysSince(row.original.stageEnteredAt, today);
        return (
          <div className="text-right font-normal text-muted-foreground tabular-nums">
            {n} {n === 1 ? "day" : "days"}
          </div>
        );
      },
    },
  );

  if (ctx.actions) {
    const actions = ctx.actions;
    columns.push({
      // "actions": the table keeps clicks here from opening the row.
      id: "actions",
      enableSorting: false,
      header: () => <span className="sr-only">Actions</span>,
      cell: ({ row }) => (
        <div className="flex justify-end">
          <DealMenu
            deal={row.original}
            actions={actions}
            archived={ctx.archived}
          />
        </div>
      ),
    });
  }

  return columns;
}

function FollowUpCell({ deal, today }: { deal: DealCard; today: string }) {
  const fu = followUpState(deal.nextFollowUpAt, today);
  if (!fu) return <span className="text-muted-foreground">—</span>;
  if (fu.kind === "overdue") {
    return <span className="font-semibold text-destructive">{fu.label}</span>;
  }
  if (fu.kind === "today") {
    return (
      <span className="inline-flex items-center gap-1.5 font-semibold">
        <span className="size-[7px] rounded-full bg-orange-500 dark:bg-orange-400" />
        Today
      </span>
    );
  }
  return <span>{fu.label}</span>;
}

/** The list at phone width: one deal per row, as the other lists do. */
export function makeDealMobileRow(
  ctx: Pick<DealColumnsContext, "stageById" | "colors">,
) {
  return function DealMobileRow({
    row,
    onRowClick,
  }: DataTableMobileRowProps<DealCard>) {
    const d = row.original;
    const { wholeFromMinor } = useFormatMoney();
    const stage = ctx.stageById.get(d.stageId);
    return (
      <MobileListRow
        onClick={onRowClick && (() => onRowClick(d))}
        title={d.customer.name}
        lines={[
          d.title,
          <span key="stage" className="inline-flex items-center gap-2">
            <span
              aria-hidden
              className={cn(
                "size-2 rounded-full",
                stage && ctx.colors.get(stage.id),
              )}
            />
            {stage?.name ?? "—"}
          </span>,
        ]}
        amount={wholeFromMinor(d.valueMinor, d.currency)}
        status={
          <span className="text-[13px]">
            <FollowUpCell deal={d} today={lagosToday()} />
          </span>
        }
      />
    );
  };
}
