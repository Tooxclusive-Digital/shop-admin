"use client";

import { useMemo, useState } from "react";
import { cn } from "@/lib/utils";
import { personTone } from "@/shared/utils/person-tone";
import { useRouter } from "next/navigation";
import type {
  PaginationState,
  RowSelectionState,
  SortingState,
  Updater,
} from "@tanstack/react-table";
import { Archive, CalendarCheck, ChevronDown, ListFilter } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/shared/ui/button";
import { DataTable } from "@/shared/ui/data-table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useFormatMoney } from "@/shared/utils/format-money";
import { createActivityApi } from "../api/pipeline.api";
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
import { formatDay, lagosToday, snoozeChoices } from "../utils/follow-up-dates";
import { initials } from "./deal-card";
import { UNDO_TOAST_MS, moveNeeds, type DealActions } from "./deal-actions";
import { dealColumns, makeDealMobileRow } from "./deal-columns";
import { MoveDialog, type MoveDetails, type MoveTarget } from "./move-dialog";
import { PickDateDialog } from "./next-follow-up";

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
 * The same deals as the board, in the admin's usual table: sorted by any
 * heading (on the server, so across every page), paged, and ticked to
 * move, hand over, snooze or archive many at once.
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
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: DEAL_LIST_PAGE,
  });
  const list = useDealList(filters, pagination);
  const bulk = useBulkDeals();
  const undoMove = useUndoMove();
  const { data: people = [] } = useAssignableUsers(canReadAll ? storeId : null);
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});
  const [bulkMove, setBulkMove] = useState<{
    target: MoveTarget;
    needsDate: boolean;
  } | null>(null);
  const [pickingDay, setPickingDay] = useState(false);

  const rows = useMemo(() => list.data?.deals ?? [], [list.data]);
  const total = list.data?.total ?? 0;
  const stageById = useMemo(
    () => new Map(stages.map((s) => [s.id, s])),
    [stages],
  );
  const colors = useMemo(() => stageColors(stages), [stages]);
  const today = lagosToday();

  // Only what's on this page counts as ticked: a deal that left the list
  // after a change drops out of the selection with it.
  const selected = rows.filter((r) => rowSelection[r.id]);
  const archived = !!filters.archived;
  const closedStage = filters.stageId
    ? stageById.get(filters.stageId)
    : undefined;
  const closedView =
    closedStage?.type === "won" || closedStage?.type === "lost";
  const canTick = canMove && !archived;
  const liveStages = stages.filter(
    (s) =>
      (s.type === "open" || s.type === "on_hold") && s.id !== filters.stageId,
  );
  const closedStages = stages.filter(
    (s) => (s.type === "won" || s.type === "lost") && s.id !== filters.stageId,
  );
  const clear = () => setRowSelection({});

  const columns = useMemo(
    () =>
      dealColumns({
        stageById,
        colors,
        money: wholeFromMinor,
        selectable: canTick,
        actions: canMove ? actions : undefined,
        archived,
      }),
    [stageById, colors, wholeFromMinor, canTick, canMove, actions, archived],
  );
  const MobileRow = useMemo(
    () => makeDealMobileRow({ stageById, colors }),
    [stageById, colors],
  );

  // The sort is the server's: a heading click re-asks from page one.
  const sorting: SortingState = [
    { id: filters.sort ?? "next_follow_up", desc: filters.dir === "desc" },
  ];
  const onSortingChange = (updater: Updater<SortingState>) => {
    const next = typeof updater === "function" ? updater(sorting) : updater;
    const by = next[0];
    onSort(
      (by?.id as DealListSort) ?? "next_follow_up",
      by?.desc ? "desc" : "asc",
    );
    setPagination((p) => ({ ...p, pageIndex: 0 }));
    clear();
  };
  const onPaginationChange = (updater: Updater<PaginationState>) => {
    setPagination(updater);
    clear();
  };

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

  if (list.isError) {
    return (
      <p className="text-sm text-muted-foreground">
        {apiMessage(list.error, "The list didn't load. Refresh to try again.")}
      </p>
    );
  }

  return (
    <div>
      {selected.length > 0 && (
        <div
          role="toolbar"
          aria-label="With the ticked deals"
          className="mb-2.5 flex flex-wrap items-center gap-2 rounded-[10px] border border-primary bg-primary/10 py-2 pr-2 pl-3.5"
        >
          <span className="mr-1.5 text-sm font-semibold text-primary">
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
                    <span
                      className={cn(
                        "inline-flex size-[22px] shrink-0 items-center justify-center rounded-full text-[11px] font-semibold",
                        personTone(p.name),
                      )}
                    >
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

          {closedStage?.type !== "lost" && (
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
            <span className="text-[14px] text-muted-foreground">Working…</span>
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

      <DataTable
        columns={columns}
        data={rows}
        isLoading={list.isLoading}
        showSearch={false}
        getRowId={(d) => d.id}
        rowSelection={rowSelection}
        onRowSelectionChange={setRowSelection}
        serverSorting={{ sorting, onSortingChange }}
        serverPagination={{
          rowCount: total,
          pagination,
          onPaginationChange,
        }}
        pageSizeOptions={[50, 100]}
        allowCustomPageSize={false}
        onRowClick={(d) => router.push(`/sales/pipeline/${d.id}`)}
        mobileRow={MobileRow}
        emptyState={
          archived
            ? {
                icon: <Archive />,
                title: "Nothing archived",
                description: "Deals you archive land here, out of the way.",
              }
            : filters.followUp
              ? {
                  icon: <CalendarCheck />,
                  title: "Nothing needs attention",
                  description:
                    "Each deal shows here on the day its follow-up is due.",
                }
              : {
                  icon: <ListFilter />,
                  title: closedStage
                    ? `No ${closedStage.name.toLowerCase()} deals yet`
                    : "No deals match",
                  description: closedStage
                    ? undefined
                    : "Try another filter, or clear the search.",
                }
        }
      />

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
