"use client";

import { useLayoutEffect, useRef, useState } from "react";
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  pointerWithin,
  rectIntersection,
  useDroppable,
  useSensor,
  useSensors,
  type CollisionDetection,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { Archive, CheckCircle2, Plus, XCircle } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Button } from "@/shared/ui/button";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useFormatMoney } from "@/shared/utils/format-money";
import { createActivityApi } from "../api/pipeline.api";
import {
  useArchiveDeal,
  useMoveDeal,
  useRestoreDeal,
  useUndoMove,
} from "../hooks/use-pipeline";
import type {
  Board,
  BoardColumn,
  DealCard as Deal,
} from "../types/pipeline.type";
import {
  addDays,
  formatDay,
  lagosDayOf,
  lagosToday,
} from "../utils/follow-up-dates";
import { DealCard, DealCardBody } from "./deal-card";
import { MoveDialog, type MoveDetails, type MoveTarget } from "./move-dialog";

type ReadyBoard = Extract<Board, { isSetUp: true }>;

type Props = {
  board: ReadyBoard;
  canMove: boolean;
  canCreate: boolean;
  onAdd: (stageId: string) => void;
  onLoadMore: (stageId: string) => void;
  loadingMore: string | null;
};

// Cards first, then whatever the pointer is over: a drop on a column's
// empty space still lands in that column.
const collisions: CollisionDetection = (args) => {
  const within = pointerWithin(args);
  return within.length ? within : rectIntersection(args);
};

type Pending = { deal: Deal; target: MoveTarget; needsDate: boolean };

// Long enough to notice a mistake and reach for Undo.
export const UNDO_TOAST_MS = 10_000;

export function PipelineBoard({
  board,
  canMove,
  canCreate,
  onAdd,
  onLoadMore,
  loadingMore,
}: Props) {
  const axios = useAxiosAuth();
  const moveDeal = useMoveDeal();
  const undoMove = useUndoMove();
  const archiveDeal = useArchiveDeal();
  const restoreDeal = useRestoreDeal();
  const [active, setActive] = useState<Deal | null>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);

  // Like Bigin and Trello: the board fills the window down to the pinned
  // won/lost bar and each column scrolls on its own, so the page never
  // does. Measured rather than guessed, since the figures and filters
  // above can wrap. Written to a CSS variable, not state: nothing else
  // needs to re-render when the window changes size.
  useLayoutEffect(() => {
    const grid = gridRef.current;
    const bar = barRef.current;
    if (!grid || !bar) return;
    const measure = () => {
      const top = grid.getBoundingClientRect().top + window.scrollY;
      const scroller = grid.parentElement;
      const scrollbar = scroller
        ? scroller.offsetHeight - scroller.clientHeight
        : 0;
      const h = window.innerHeight - top - scrollbar - bar.offsetHeight - 8;
      grid.style.setProperty("--column-h", `${Math.max(280, Math.floor(h))}px`);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(document.body);
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, []);
  const [pending, setPending] = useState<Pending | null>(null);

  const sensors = useSensors(
    // A few pixels before a drag starts, so a click still opens the deal.
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 220, tolerance: 6 },
    }),
    useSensor(KeyboardSensor),
  );

  // Nothing anywhere, as opposed to nothing matching a filter.
  const boardEmpty =
    board.summary.openCount === 0 && board.stages.every((s) => !s.count);

  const won = board.closedStages.find((s) => s.type === "won");
  const lost = board.closedStages.find((s) => s.type === "lost");

  const onDragStart = (e: DragStartEvent) =>
    setActive((e.active.data.current?.deal as Deal) ?? null);

  const onDragEnd = (e: DragEndEvent) => {
    setActive(null);
    const deal = e.active.data.current?.deal as Deal | undefined;
    const overId = e.over?.id ? String(e.over.id) : null;
    if (!deal || !overId) return;

    if (overId === "archive") return archive(deal);

    const [kind, stageId] = overId.split(":");
    if (kind === "won" && won) return move(deal, won, {});
    if (kind === "lost" && lost) {
      return setPending({ deal, target: lost, needsDate: false });
    }
    if (kind !== "stage" || stageId === deal.stageId) return;

    const column = board.stages.find((s) => s.id === stageId);
    if (!column) return;
    const target = { id: column.id, name: column.name, type: column.type };
    const hasDefault =
      column.followUpDays !== null || column.followUpOnNeededBy;

    if (column.type === "on_hold" || !hasDefault) {
      setPending({ deal, target, needsDate: column.type !== "on_hold" });
      return;
    }
    move(deal, target, {}, defaultDay(column, deal));
  };

  const move = (
    deal: Deal,
    target: MoveTarget,
    details: MoveDetails,
    shownDay?: string | null,
  ) => {
    const { note, ...payload } = details;
    moveDeal.mutate(
      {
        dealId: deal.id,
        stageId: target.id,
        version: deal.version,
        toColumn:
          target.type === "won" || target.type === "lost" ? "off" : "live",
        ...payload,
      },
      {
        onSuccess: async (res) => {
          setPending(null);
          if (note) {
            await createActivityApi(axios, deal.id, {
              type: "note",
              body: note,
            }).catch(() => toast.error("The move saved, but the note didn't"));
          }
          const day = details.nextFollowUpOn ?? shownDay;
          const message =
            target.type === "won"
              ? `${deal.customer.name} marked as won.`
              : target.type === "lost"
                ? `${deal.customer.name} marked as lost.`
                : `${deal.customer.name} moved to ${target.name}.${day ? ` Next follow-up ${formatDay(day)}.` : ""}`;
          toast.success(message, {
            duration: UNDO_TOAST_MS,
            action: res.moveId
              ? {
                  label: "Undo",
                  onClick: () =>
                    undoMove.mutate({ dealId: deal.id, moveId: res.moveId! }),
                }
              : undefined,
          });
        },
      },
    );
  };

  const archive = (deal: Deal) =>
    archiveDeal.mutate(
      { dealId: deal.id, version: deal.version },
      {
        onSuccess: () =>
          toast.success(`${deal.customer.name} archived.`, {
            duration: UNDO_TOAST_MS,
            action: {
              label: "Undo",
              // Back with the follow-up it had, if that day hasn't gone;
              // otherwise the stage's default.
              onClick: () => {
                const day = deal.nextFollowUpAt
                  ? lagosDayOf(deal.nextFollowUpAt)
                  : null;
                restoreDeal.mutate({
                  dealId: deal.id,
                  nextFollowUpOn: day && day >= lagosToday() ? day : null,
                });
              },
            },
          }),
      },
    );

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={collisions}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      onDragCancel={() => setActive(null)}
      accessibility={{
        screenReaderInstructions: {
          draggable:
            "To move a deal, press space or enter, use the arrow keys to reach a stage, and press space or enter again. Press escape to cancel.",
        },
      }}
    >
      <div className="overflow-x-auto pb-1">
        <div
          ref={gridRef}
          className="grid gap-2.5"
          style={{
            // Wide enough for a customer and product name to read in full;
            // the board scrolls sideways rather than squeeze the columns.
            gridTemplateColumns: `repeat(${board.stages.length}, minmax(264px, 1fr))`,
            minWidth: board.stages.length * 274,
          }}
        >
          {board.stages.map((col, i) => (
            <Column
              key={col.id}
              column={col}
              emptyHint={i === 0 && boardEmpty}
              canMove={canMove}
              canCreate={canCreate}
              onAdd={onAdd}
              onLoadMore={onLoadMore}
              loadingMore={loadingMore === col.id}
            />
          ))}
        </div>
      </div>

      {/* Won, lost and archived, pinned to the foot of the window like a
          form's save bar: always in reach to drop on, with what's in each,
          however tall the window or long the board. The left edge follows
          the sidebar, which narrows in Sales view. */}
      <div
        ref={barRef}
        className="fixed inset-x-0 bottom-0 z-30 border-t bg-background/95 pb-20 backdrop-blur md:left-[var(--admin-main-ml,255px)] md:pb-0"
      >
        <div className="px-3 py-2.5 sm:px-5">
          <div className="grid w-full grid-cols-3 gap-2.5">
            {won && (
              <DropZone
                id={`won:${won.id}`}
                icon={<CheckCircle2 />}
                label={won.name}
                detail={closedDetail(won, board.currency)}
                dragging={!!active}
              />
            )}
            {lost && (
              <DropZone
                id={`lost:${lost.id}`}
                icon={<XCircle />}
                label={lost.name}
                detail={closedDetail(lost, board.currency)}
                dragging={!!active}
              />
            )}
            <DropZone
              id="archive"
              icon={<Archive />}
              label="Archive"
              detail="Off the board, no reminders"
              dragging={!!active}
            />
          </div>
        </div>
      </div>

      <DragOverlay dropAnimation={null}>
        {active ? <DealCardBody deal={active} lifted /> : null}
      </DragOverlay>

      <MoveDialog
        open={!!pending}
        target={pending?.target ?? null}
        needsDate={pending?.needsDate}
        deal={
          pending
            ? {
                customerName: pending.deal.customer.name,
                title: pending.deal.title,
                valueMinor: pending.deal.valueMinor,
                currency: pending.deal.currency,
              }
            : null
        }
        isSubmitting={moveDeal.isPending}
        onCancel={() => setPending(null)}
        onConfirm={(details) =>
          pending && move(pending.deal, pending.target, details)
        }
      />
    </DndContext>
  );
}

/** What the server will pick when no date is given, to say so in the toast. */
function defaultDay(column: BoardColumn, deal: Deal): string | null {
  const today = lagosToday();
  if (column.followUpOnNeededBy && deal.neededBy && deal.neededBy >= today) {
    return deal.neededBy;
  }
  return addDays(today, column.followUpDays ?? 3);
}

function Column({
  column,
  emptyHint,
  canMove,
  canCreate,
  onAdd,
  onLoadMore,
  loadingMore,
}: {
  column: BoardColumn;
  emptyHint?: boolean;
  canMove: boolean;
  canCreate: boolean;
  onAdd: (stageId: string) => void;
  onLoadMore: (stageId: string) => void;
  loadingMore: boolean;
}) {
  const { wholeFromMinor } = useFormatMoney();
  const { setNodeRef, isOver } = useDroppable({ id: `stage:${column.id}` });

  return (
    <section
      ref={setNodeRef}
      aria-label={column.name}
      className={cn(
        "flex h-[var(--column-h,60vh)] min-h-0 flex-col gap-2 rounded-[10px] bg-muted p-2 transition-shadow dark:bg-background",
        isOver && "ring-[1.5px] ring-primary ring-inset",
      )}
    >
      <div className="flex items-start justify-between gap-2 px-1 pt-1 pb-1.5">
        <div className="min-w-0">
          <div className="flex items-baseline gap-1.5">
            <span className="truncate text-[13.5px] font-semibold">
              {column.name}
            </span>
            <span className="text-[12.5px] text-muted-foreground tabular-nums">
              {column.count}
            </span>
          </div>
          <div className="mt-0.5 text-[12.5px] text-muted-foreground tabular-nums">
            {wholeFromMinor(column.totalMinor)}
          </div>
        </div>
        {canCreate && column.type === "open" && (
          <button
            type="button"
            aria-label={`Add a deal to ${column.name}`}
            onClick={() => onAdd(column.id)}
            className="inline-flex size-[26px] items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-background hover:text-foreground"
          >
            <Plus className="size-3.5" />
          </button>
        )}
      </div>

      {/* The cards scroll inside the column, so a long stage never
          pushes the page down past the bar. */}
      <div className="-mx-1 flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto px-1 pb-1">
        {emptyHint && (
          <div className="rounded-lg border border-dashed px-3 py-4 text-[13px] text-muted-foreground">
            No deals yet.
            {canCreate && (
              <>
                {" "}
                Press{" "}
                <kbd className="rounded border bg-background px-1 font-sans text-[11px]">
                  N
                </kbd>{" "}
                or{" "}
                <button
                  type="button"
                  onClick={() => onAdd(column.id)}
                  className="font-semibold text-primary hover:underline"
                >
                  add one here
                </button>
                .
              </>
            )}
          </div>
        )}

        {column.deals.map((deal) => (
          <DealCard
            key={deal.id}
            deal={deal}
            confirmed={column.followUpOnNeededBy}
            disabled={!canMove}
          />
        ))}

        {column.hasMore && (
          <Button
            variant="ghost"
            size="sm"
            className="text-muted-foreground"
            onClick={() => onLoadMore(column.id)}
            isLoading={loadingMore}
          >
            Show {Math.min(25, column.count - column.deals.length)} more
          </Button>
        )}
      </div>
    </section>
  );
}

function DropZone({
  id,
  icon,
  label,
  detail,
  dragging,
}: {
  id: string;
  icon: React.ReactNode;
  label: string;
  detail: React.ReactNode;
  dragging: boolean;
}) {
  const { setNodeRef, isOver } = useDroppable({ id });
  return (
    <div
      ref={setNodeRef}
      className={cn(
        "flex h-11 min-w-0 items-center gap-2 rounded-[10px] border px-3 transition-colors sm:gap-2.5 sm:px-4 [&_svg]:size-4 [&_svg]:shrink-0",
        isOver
          ? "border-primary bg-primary/10 text-primary"
          : dragging
            ? "border-dashed border-primary/60 bg-background"
            : "bg-muted dark:bg-background",
      )}
    >
      <span className={isOver ? "text-primary" : "text-muted-foreground"}>
        {icon}
      </span>
      <span className="truncate text-sm font-semibold">{label}</span>
      <span
        className={cn(
          "ml-auto hidden truncate text-[12.5px] tabular-nums lg:inline",
          isOver ? "text-primary" : "text-muted-foreground",
        )}
      >
        {detail}
      </span>
    </div>
  );
}

/** "4 deals · ₦6,350,000", like the open columns' headers. */
function ClosedDetail({
  stage,
  currency,
}: {
  stage: { count: number; totalMinor: number };
  currency: string;
}) {
  const { wholeFromMinor } = useFormatMoney();
  // A backend from before these counts sends none; say nothing then.
  if (stage.count === undefined) return null;
  return (
    <>
      {stage.count} {stage.count === 1 ? "deal" : "deals"} ·{" "}
      {wholeFromMinor(stage.totalMinor, currency)}
    </>
  );
}

const closedDetail = (
  stage: { count: number; totalMinor: number },
  currency: string,
) => <ClosedDetail stage={stage} currency={currency} />;
