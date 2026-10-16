"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, ChevronDown } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Button } from "@/shared/ui/button";
import { Checkbox } from "@/shared/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import Loading from "@/shared/ui/loading";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useFormatMoney } from "@/shared/utils/format-money";
import { createActivityApi } from "../api/pipeline.api";
import { SOURCE_LABELS } from "../config/pipeline-labels";
import { stageColors } from "../config/stage-colors";
import {
  DEAL_LIST_PAGE,
  apiMessage,
  useAssignableUsers,
  useBulkDeals,
  useDealList,
  useUndoMove,
} from "../hooks/use-pipeline";
import type {
  BulkDealAction,
  BulkDealsResult,
  DealListFilters,
  DealListSort,
  Stage,
} from "../types/pipeline.type";
import {
  daysBetween,
  daysSince,
  followUpState,
  formatDay,
  formatShortDay,
  lagosToday,
  snoozeChoices,
} from "../utils/follow-up-dates";
import { initials } from "./deal-card";
import {
  DealMenu,
  UNDO_TOAST_MS,
  moveNeeds,
  type DealActions,
} from "./deal-actions";
import { MoveDialog, type MoveDetails, type MoveTarget } from "./move-dialog";
import { PickDateDialog } from "./next-follow-up";

/** A needed-by date this close is flagged, as on the cards. */
const NEEDED_BY_WARNING_DAYS = 7;

type Column = {
  sort: DealListSort;
  label: string;
  /** The way a first click sorts. */
  first: "asc" | "desc";
  align?: "right";
};

const COLUMNS: Column[] = [
  { sort: "customer", label: "Deal", first: "asc" },
  { sort: "stage", label: "Stage", first: "asc" },
  { sort: "value", label: "Value", first: "desc", align: "right" },
  { sort: "owner", label: "Owner", first: "asc" },
  { sort: "next_follow_up", label: "Next follow-up", first: "asc" },
  { sort: "needed_by", label: "Needed by", first: "asc" },
  { sort: "source", label: "Source", first: "asc" },
  { sort: "in_stage", label: "In stage", first: "desc", align: "right" },
];

export const firstDirFor = (sort: DealListSort) =>
  COLUMNS.find((c) => c.sort === sort)?.first ?? "asc";

type Props = {
  filters: DealListFilters;
  stages: Stage[];
  actions: DealActions;
  storeId: string;
  canMove: boolean;
  canReadAll: boolean;
  onSort: (sort: DealListSort, dir: "asc" | "desc") => void;
};

const plural = (n: number) => `${n} ${n === 1 ? "deal" : "deals"}`;

/**
 * The same deals as the board, as a table: sorted by any column, and
 * ticked to move, hand over, snooze or archive many at once.
 */
export function DealList({
  filters,
  stages,
  actions,
  storeId,
  canMove,
  canReadAll,
  onSort,
}: Props) {
  const router = useRouter();
  const axios = useAxiosAuth();
  const { wholeFromMinor } = useFormatMoney();
  const list = useDealList(filters);
  const bulk = useBulkDeals();
  const undoMove = useUndoMove();
  const { data: people = [] } = useAssignableUsers(canReadAll ? storeId : null);
  const [ticked, setTicked] = useState<Set<string>>(() => new Set());
  const [bulkMove, setBulkMove] = useState<{
    target: MoveTarget;
    needsDate: boolean;
  } | null>(null);
  const [pickingDay, setPickingDay] = useState(false);

  const rows = useMemo(
    () => list.data?.pages.flatMap((p) => p.deals) ?? [],
    [list.data],
  );
  const total = list.data?.pages[0]?.total ?? 0;
  const stageById = useMemo(
    () => new Map(stages.map((s) => [s.id, s])),
    [stages],
  );
  const colors = useMemo(() => stageColors(stages), [stages]);
  const today = lagosToday();

  // Only what's still on screen counts as ticked: a deal that left the
  // list after a change drops out of the selection with it.
  const selected = rows.filter((r) => ticked.has(r.id));
  const archived = !!filters.archived;
  const closedView =
    !!filters.stageId &&
    ["won", "lost"].includes(stageById.get(filters.stageId)?.type ?? "");
  const canTick = canMove && !archived;
  const liveStages = stages.filter(
    (s) =>
      (s.type === "open" || s.type === "on_hold") && s.id !== filters.stageId,
  );
  const closedStages = stages.filter(
    (s) => (s.type === "won" || s.type === "lost") && s.id !== filters.stageId,
  );
  const allTicked = rows.length > 0 && selected.length === rows.length;

  const toggle = (id: string) =>
    setTicked((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const clear = () => setTicked(new Set());

  const run = (
    payload: BulkDealAction,
    say: (n: number) => string,
    after?: (r: BulkDealsResult) => void,
  ) => {
    const refs = selected.map((d) => ({ id: d.id, version: d.version }));
    bulk.mutate(
      { ...payload, deals: refs },
      {
        onSuccess: (r) => {
          clear();
          setBulkMove(null);
          if (r.done.length) {
            const moveIds = r.done.filter((d) => d.moveId);
            toast.success(say(r.done.length), {
              duration: UNDO_TOAST_MS,
              action: moveIds.length
                ? {
                    label: "Undo",
                    onClick: () =>
                      moveIds.forEach((d) =>
                        undoMove.mutate({ dealId: d.id, moveId: d.moveId! }),
                      ),
                  }
                : undefined,
            });
          }
          if (r.failed.length) {
            // The same reason for each, usually; one is enough to act on.
            toast.error(
              `${plural(r.failed.length)} left as ${r.failed.length === 1 ? "it was" : "they were"}. ${r.failed[0].message}`,
            );
          }
          after?.(r);
        },
      },
    );
  };

  const moveSelected = (stage: Stage, details: MoveDetails = {}) => {
    const { note, ...rest } = details;
    run(
      { action: "move", stageId: stage.id, ...rest },
      (n) =>
        stage.type === "won" || stage.type === "lost"
          ? `${plural(n)} marked as ${stage.name.toLowerCase()}.`
          : `${plural(n)} moved to ${stage.name}.`,
      // Why they're on hold goes on each deal's timeline, as one move's
      // note would.
      (r) => {
        if (!note) return;
        Promise.all(
          r.done.map((d) =>
            createActivityApi(axios, d.id, { type: "note", body: note }),
          ),
        ).catch(() => toast.error("The moves saved, but the note didn't"));
      },
    );
  };

  const pickMove = (stage: Stage) => {
    const needs = moveNeeds(stage);
    if (needs === "nothing") return moveSelected(stage);
    setBulkMove({
      target: { id: stage.id, name: stage.name, type: stage.type },
      needsDate: needs === "date",
    });
  };

  const snoozeSelected = (day: string) =>
    run(
      { action: "snooze", dueOn: day },
      (n) => `${plural(n)} snoozed to ${formatDay(day)}.`,
    );

  const sortBy = (col: Column) => {
    if (filters.sort === col.sort) {
      onSort(col.sort, filters.dir === "asc" ? "desc" : "asc");
    } else {
      onSort(col.sort, col.first);
    }
  };

  if (list.isLoading) return <Loading />;
  if (list.isError) {
    return (
      <p className="text-sm text-muted-foreground">
        {apiMessage(list.error, "The list didn't load. Refresh to try again.")}
      </p>
    );
  }

  return (
    <div className="flex flex-col md:h-full md:min-h-0">
      {selected.length > 0 && (
        <div
          role="toolbar"
          aria-label="With the ticked deals"
          className="mb-2.5 flex flex-wrap items-center gap-2 rounded-[10px] border border-primary bg-primary/10 py-2 pr-2 pl-3.5"
        >
          <span className="mr-1.5 text-[13.5px] font-semibold text-primary">
            {selected.length} selected
          </span>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className="bg-background">
                {closedView ? "Reopen in" : "Move to stage"}
                <ChevronDown className="text-muted-foreground" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-48">
              {liveStages.map((s) => (
                <DropdownMenuItem key={s.id} onSelect={() => pickMove(s)}>
                  {s.name}
                </DropdownMenuItem>
              ))}
              {!closedView && closedStages.length > 0 && (
                <>
                  <DropdownMenuSeparator />
                  {closedStages.map((s) => (
                    <DropdownMenuItem key={s.id} onSelect={() => pickMove(s)}>
                      {s.name}
                    </DropdownMenuItem>
                  ))}
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>

          {canReadAll && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className="bg-background">
                  Change owner
                  <ChevronDown className="text-muted-foreground" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="start"
                className="max-h-72 w-56 overflow-y-auto"
              >
                <DropdownMenuLabel className="text-xs text-muted-foreground">
                  Hand them to
                </DropdownMenuLabel>
                {people.map((p) => (
                  <DropdownMenuItem
                    key={p.id}
                    onSelect={() =>
                      run(
                        { action: "owner", ownerUserId: p.id },
                        (n) =>
                          `${plural(n)} handed to ${p.isYou ? "you" : p.name}.`,
                      )
                    }
                  >
                    <span className="inline-flex size-[22px] shrink-0 items-center justify-center rounded-full bg-secondary text-[10px] font-semibold">
                      {initials(p.name)}
                    </span>
                    <span className="truncate">
                      {p.name}
                      {p.isYou && (
                        <span className="text-muted-foreground"> (you)</span>
                      )}
                    </span>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          )}

          {!closedView && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className="bg-background">
                  Snooze
                  <ChevronDown className="text-muted-foreground" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-44">
                {snoozeChoices(today).map((c) => (
                  <DropdownMenuItem
                    key={c.label}
                    onSelect={() => snoozeSelected(c.day)}
                  >
                    {c.label}
                  </DropdownMenuItem>
                ))}
                <DropdownMenuItem onSelect={() => setPickingDay(true)}>
                  Pick a date…
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}

          <Button
            variant="outline"
            size="sm"
            className="bg-background"
            onClick={() =>
              run({ action: "archive" }, (n) => `${plural(n)} archived.`)
            }
          >
            Archive
          </Button>

          <span className="flex-1" />
          {bulk.isPending && (
            <span className="text-[13px] text-muted-foreground">Working…</span>
          )}
          <Button
            variant="ghost"
            size="sm"
            className="text-primary hover:text-primary"
            onClick={clear}
          >
            Clear
          </Button>
        </div>
      )}

      <div className="overflow-auto rounded-[10px] border md:min-h-0 md:flex-1">
        <table className="w-full min-w-[1000px] border-collapse text-sm">
          <thead className="sticky top-0 z-10 bg-background shadow-[inset_0_-1px_0_var(--border)]">
            <tr className="text-[13px] text-muted-foreground">
              {canTick && (
                <th className="w-10 py-2.5 pr-1 pl-3.5 text-left">
                  <Checkbox
                    aria-label="Select every deal shown"
                    checked={
                      allTicked
                        ? true
                        : selected.length
                          ? "indeterminate"
                          : false
                    }
                    onCheckedChange={() =>
                      setTicked(
                        allTicked ? new Set() : new Set(rows.map((r) => r.id)),
                      )
                    }
                    className="rounded-[4px]"
                  />
                </th>
              )}
              {COLUMNS.map((col) => {
                const active = filters.sort === col.sort;
                const Arrow = filters.dir === "asc" ? ArrowUp : ArrowDown;
                return (
                  <th
                    key={col.sort}
                    aria-sort={
                      active
                        ? filters.dir === "asc"
                          ? "ascending"
                          : "descending"
                        : undefined
                    }
                    className={cn(
                      "px-3 py-2.5 font-medium whitespace-nowrap",
                      col.align === "right" ? "text-right" : "text-left",
                    )}
                  >
                    <button
                      type="button"
                      onClick={() => sortBy(col)}
                      className={cn(
                        "inline-flex items-center gap-1 rounded-sm outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring",
                        active && "font-semibold text-foreground",
                      )}
                    >
                      {col.label}
                      {active && <Arrow className="size-3.5" aria-hidden />}
                    </button>
                  </th>
                );
              })}
              <th className="w-12" aria-label="Actions" />
            </tr>
          </thead>
          <tbody>
            {rows.map((d) => {
              const stage = stageById.get(d.stageId);
              const fu = followUpState(d.nextFollowUpAt, today);
              const neededIn = d.neededBy
                ? daysBetween(today, d.neededBy)
                : null;
              const neededSoon =
                !stage?.followUpOnNeededBy &&
                stage?.type !== "won" &&
                neededIn !== null &&
                neededIn >= 0 &&
                neededIn <= NEEDED_BY_WARNING_DAYS;
              const inStage = daysSince(d.stageEnteredAt, today);
              const isTicked = ticked.has(d.id);
              return (
                <tr
                  key={d.id}
                  onClick={() => router.push(`/sales/pipeline/${d.id}`)}
                  className={cn(
                    "cursor-pointer border-b transition-colors last:border-b-0",
                    isTicked ? "bg-primary/[0.07]" : "hover:bg-muted/60",
                  )}
                >
                  {canTick && (
                    <td
                      className="py-2.5 pr-1 pl-3.5"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <Checkbox
                        aria-label={`Select ${d.customer.name}`}
                        checked={isTicked}
                        onCheckedChange={() => toggle(d.id)}
                        className="rounded-[4px]"
                      />
                    </td>
                  )}
                  <td className="max-w-[220px] px-3 py-2.5">
                    <Link
                      href={`/sales/pipeline/${d.id}`}
                      onClick={(e) => e.stopPropagation()}
                      className="block truncate font-semibold hover:underline"
                    >
                      {d.customer.name}
                    </Link>
                    <div className="truncate text-[13px] text-muted-foreground">
                      {d.title}
                    </div>
                  </td>
                  <td className="px-3 py-2.5 whitespace-nowrap">
                    {stage ? (
                      <span className="inline-flex items-center gap-2">
                        <span
                          aria-hidden
                          className={cn(
                            "size-2 shrink-0 rounded-full",
                            colors.get(stage.id),
                          )}
                        />
                        {stage.name}
                      </span>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className="px-3 py-2.5 text-right font-medium whitespace-nowrap tabular-nums">
                    {wholeFromMinor(d.valueMinor, d.currency)}
                  </td>
                  <td className="px-3 py-2.5 whitespace-nowrap">
                    {d.owner ? (
                      <span className="inline-flex items-center gap-2">
                        <span className="inline-flex size-[22px] items-center justify-center rounded-full bg-secondary text-[10px] font-semibold">
                          {initials(d.owner.name)}
                        </span>
                        {d.owner.name}
                      </span>
                    ) : (
                      <span className="text-muted-foreground">Nobody yet</span>
                    )}
                  </td>
                  <td className="px-3 py-2.5 whitespace-nowrap">
                    {fu?.kind === "overdue" ? (
                      <span className="font-semibold text-destructive">
                        {fu.label}
                      </span>
                    ) : fu?.kind === "today" ? (
                      <span className="inline-flex items-center gap-1.5 font-semibold">
                        <span className="size-[7px] rounded-full bg-orange-500 dark:bg-orange-400" />
                        Today
                      </span>
                    ) : fu ? (
                      fu.label
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </td>
                  <td
                    className={cn(
                      "px-3 py-2.5 whitespace-nowrap",
                      neededSoon
                        ? "font-semibold text-amber-700 dark:text-amber-400"
                        : !d.neededBy && "text-muted-foreground",
                    )}
                  >
                    {d.neededBy ? formatShortDay(d.neededBy, today) : "—"}
                  </td>
                  <td className="px-3 py-2.5 whitespace-nowrap text-muted-foreground">
                    {SOURCE_LABELS[d.source] ?? d.source}
                  </td>
                  <td className="px-3 py-2.5 text-right whitespace-nowrap text-muted-foreground tabular-nums">
                    {inStage} {inStage === 1 ? "day" : "days"}
                  </td>
                  <td
                    className="py-2 pr-2.5 pl-1 text-right"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {canMove && (
                      <DealMenu
                        deal={d}
                        actions={actions}
                        archived={archived}
                      />
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>

        {rows.length === 0 && (
          <p className="px-4 py-10 text-center text-sm text-muted-foreground">
            {archived
              ? "Nothing archived. Deals you archive land here, out of the way and off everyone's reminders."
              : "No deals match. Try another filter, or clear the search."}
          </p>
        )}

        {list.hasNextPage && (
          <div className="flex items-center justify-center gap-3 border-t px-4 py-2.5 text-[13px] text-muted-foreground">
            Showing {rows.length} of {total}
            <Button
              variant="ghost"
              size="sm"
              onClick={() => list.fetchNextPage()}
              isLoading={list.isFetchingNextPage}
            >
              Show {Math.min(DEAL_LIST_PAGE, total - rows.length)} more
            </Button>
          </div>
        )}
      </div>

      <MoveDialog
        open={!!bulkMove}
        target={bulkMove?.target ?? null}
        needsDate={bulkMove?.needsDate}
        deal={null}
        description={plural(selected.length)}
        isSubmitting={bulk.isPending}
        onCancel={() => setBulkMove(null)}
        onConfirm={(details) => {
          const stage = bulkMove && stageById.get(bulkMove.target.id);
          if (stage) moveSelected(stage, details);
        }}
      />
      <PickDateDialog
        open={pickingDay}
        title="Snooze until"
        onCancel={() => setPickingDay(false)}
        onPick={(day) => {
          setPickingDay(false);
          snoozeSelected(day);
        }}
      />
    </div>
  );
}
