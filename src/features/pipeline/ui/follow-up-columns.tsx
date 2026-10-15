"use client";

import Link from "next/link";
import type { ColumnDef } from "@tanstack/react-table";
import { Check, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/shared/ui/button";
import type { DataTableMobileRowProps } from "@/shared/ui/data-table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import { stageColor } from "../config/stage-colors";
import type { FollowUpRow, FollowUpTab } from "../types/pipeline.type";
import {
  addDays,
  followUpState,
  formatDay,
  lagosDayOf,
  snoozeChoices,
} from "../utils/follow-up-dates";
import { initials } from "./deal-card";

export type FollowUpColumnsContext = {
  tab: FollowUpTab;
  today: string;
  /** Left out when every row is one store's. */
  showStore: boolean;
  /** Left out when every row is yours. */
  showWhose: boolean;
  /** Done and Snooze, for people who can change deals. */
  canAct: boolean;
  onDone: (row: FollowUpRow) => void;
  onSnooze: (row: FollowUpRow, day: string) => void;
  onPickDay: (row: FollowUpRow) => void;
};

/** The Follow-ups list: one row per thing to do, each from its own deal. */
export function followUpColumns(
  ctx: FollowUpColumnsContext,
): ColumnDef<FollowUpRow>[] {
  const done = ctx.tab === "done";
  const columns: ColumnDef<FollowUpRow>[] = [
    {
      id: "due",
      header: done ? "Done" : "Due",
      cell: ({ row }) => <WhenCell row={row.original} ctx={ctx} />,
    },
    {
      id: "deal",
      header: "Deal",
      cell: ({ row }) => {
        const f = row.original;
        return (
          <div className="max-w-[220px]">
            <Link
              href={`/sales/pipeline/${f.dealId}`}
              onClick={(e) => e.stopPropagation()}
              className="block truncate font-semibold text-primary hover:underline"
            >
              {f.customerName}
            </Link>
            <div className="truncate text-[13px] font-normal text-muted-foreground">
              {f.dealTitle}
            </div>
          </div>
        );
      },
    },
  ];

  if (ctx.showStore) {
    columns.push({
      id: "store",
      header: "Store",
      cell: ({ row }) => (
        <span className="whitespace-nowrap font-normal">
          {row.original.storeName}
        </span>
      ),
    });
  }

  columns.push(
    {
      id: "stage",
      header: "Stage",
      cell: ({ row }) => <StageDot row={row.original} />,
    },
    {
      id: "to_do",
      header: "To do",
      cell: ({ row }) => {
        const body = row.original.body?.trim();
        return (
          <div
            className={cn(
              "line-clamp-2 min-w-[180px] max-w-[300px] whitespace-normal font-normal",
              !body && "text-muted-foreground",
            )}
          >
            {body || "Follow up"}
          </div>
        );
      },
    },
  );

  if (ctx.showWhose) {
    columns.push({
      id: "whose",
      header: "Whose",
      cell: ({ row }) => {
        const whose = row.original.whose;
        if (!whose) return <span className="text-muted-foreground">Nobody</span>;
        return (
          <span className="inline-flex items-center gap-2 whitespace-nowrap font-normal">
            <span className="inline-flex size-[22px] items-center justify-center rounded-full bg-secondary text-[10px] font-semibold">
              {initials(whose.name)}
            </span>
            {whose.isYou ? "You" : whose.name}
          </span>
        );
      },
    });
  }

  if (ctx.canAct && !done) {
    columns.push({
      // "actions": the table keeps clicks here from opening the row.
      id: "actions",
      header: () => <span className="sr-only">Actions</span>,
      cell: ({ row }) => (
        <div className="flex justify-end gap-2">
          <RowActions row={row.original} ctx={ctx} />
        </div>
      ),
    });
  }

  return columns;
}

function WhenCell({
  row,
  ctx,
}: {
  row: FollowUpRow;
  ctx: Pick<FollowUpColumnsContext, "today">;
}) {
  if (row.doneAt) {
    const day = lagosDayOf(row.doneAt);
    return (
      <span className="whitespace-nowrap font-normal">
        {day === ctx.today
          ? "Today"
          : day === addDays(ctx.today, -1)
            ? "Yesterday"
            : formatDay(day, ctx.today)}
      </span>
    );
  }
  const state = followUpState(row.dueAt, ctx.today);
  if (!state) return <span className="text-muted-foreground">—</span>;
  if (state.kind === "overdue") {
    return (
      <span className="whitespace-nowrap font-semibold text-destructive">
        {state.label}
      </span>
    );
  }
  if (state.kind === "today") {
    return (
      <span className="inline-flex items-center gap-1.5 font-semibold">
        <span className="size-[7px] rounded-full bg-orange-500 dark:bg-orange-400" />
        Today
      </span>
    );
  }
  return <span className="whitespace-nowrap font-normal">{state.label}</span>;
}

function StageDot({ row }: { row: FollowUpRow }) {
  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap font-normal">
      <span
        aria-hidden
        className={cn(
          "size-2 shrink-0 rounded-full",
          stageColor(row.stageType, row.stageOpenRank),
        )}
      />
      {row.stageName}
    </span>
  );
}

function RowActions({
  row,
  ctx,
  large,
}: {
  row: FollowUpRow;
  ctx: FollowUpColumnsContext;
  /** Phone rows: full-width, thumb-sized buttons. */
  large?: boolean;
}) {
  const size = large ? "h-11 flex-1 text-sm" : "h-8 px-2.5 text-[13px]";
  return (
    <>
      <Button
        variant="outline"
        className={size}
        onClick={(e) => {
          e.stopPropagation();
          ctx.onDone(row);
        }}
      >
        <Check />
        Done
      </Button>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="outline"
            className={size}
            onClick={(e) => e.stopPropagation()}
          >
            Snooze
            <ChevronDown className="text-muted-foreground" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" onClick={(e) => e.stopPropagation()}>
          {snoozeChoices(ctx.today).map((c) => (
            <DropdownMenuItem
              key={c.label}
              onSelect={() => ctx.onSnooze(row, c.day)}
            >
              {c.label}
            </DropdownMenuItem>
          ))}
          <DropdownMenuItem onSelect={() => ctx.onPickDay(row)}>
            Pick a date…
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  );
}

/** At phone width, one card per follow-up, with the buttons on it. */
export function makeFollowUpMobileRow(ctx: FollowUpColumnsContext) {
  return function FollowUpMobileRow({
    row,
    onRowClick,
  }: DataTableMobileRowProps<FollowUpRow>) {
    const f = row.original;
    const body = f.body?.trim();
    return (
      <div
        className={cn("p-4", onRowClick && "cursor-pointer active:bg-muted/40")}
        onClick={() => onRowClick?.(f)}
      >
        <div className="flex items-center justify-between gap-3 text-[12.5px]">
          <WhenCell row={f} ctx={ctx} />
          {ctx.showStore && (
            <span className="truncate text-muted-foreground">
              {f.storeName}
            </span>
          )}
        </div>
        <div className="mt-1.5 truncate text-[14.5px] font-semibold">
          {f.customerName}
        </div>
        <div className="truncate text-[13px] text-muted-foreground">
          {f.dealTitle} · {f.stageName}
        </div>
        <div
          className={cn(
            "mt-2 text-[13.5px]",
            !body && "text-muted-foreground",
          )}
        >
          {body || "Follow up"}
        </div>
        {ctx.canAct && ctx.tab !== "done" && (
          <div className="mt-2.5 flex gap-2">
            <RowActions row={f} ctx={ctx} large />
          </div>
        )}
      </div>
    );
  };
}
