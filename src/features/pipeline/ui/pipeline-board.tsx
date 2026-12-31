"use client";

import { useState } from "react";
import type { useStageMutations } from "../hooks/use-pipeline";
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
import { cn } from "@/lib/utils";
import { Button } from "@/shared/ui/button";
import { useFormatMoney } from "@/shared/utils/format-money";
import { ARCHIVED_COLOR, stageColors } from "../config/stage-colors";
import type {
  Board,
  CardPile,
  DealCard as Deal,
  Stage,
} from "../types/pipeline.type";
import { DealCard, DealCardBody } from "./deal-card";
import type { DealActions } from "./deal-actions";
import { StageMenu } from "./stage-menu";

/** Changing stages from the board, for people who manage the pipeline. */
export type StageEditing = {
  /** The pipeline's stages, with every deal counted, not just the shown. */
  stages: Stage[];
  mutations: ReturnType<typeof useStageMutations>;
};

type ReadyBoard = Extract<Board, { isSetUp: true }>;

/** A column's key for paging: its stage, or the archived column. */
export const ARCHIVED_COLUMN = "archived";

type Props = {
  board: ReadyBoard;
  actions: DealActions;
  canMove: boolean;
  canCreate: boolean;
  onAdd: (stageId: string) => void;
  onLoadMore: (columnKey: string) => void;
  loadingMore: string | null;
  editing?: StageEditing;
  /** A filter or a search is on, so an empty board isn't a new one. */
  narrowed?: boolean;
};

// Cards first, then whatever the pointer is over: a drop on a column's
// empty space still lands in that column.
const collisions: CollisionDetection = (args) => {
  const within = pointerWithin(args);
  return within.length ? within : rectIntersection(args);
};

export type ColumnSpec = {
  key: string;
  dropId: string;
  name: string;
  pile: CardPile;
  kind: "live" | "closed" | "archived";
  /** The strip along the column's top, as a background class. */
  color?: string;
  icon?: React.ReactNode;
  /** Live columns: whether a needed-by date counts as confirmed here. */
  confirmed?: boolean;
  /** A won column's name, for its cards to say when they got there. */
  wonStage?: string;
  canAdd?: boolean;
  /** What an empty column says. */
  emptyText?: string;
};

/**
 * The live stages, then won and lost, then archived: every deal has a
 * column to be dragged to and found in, as in Bigin. The phone board
 * shows the same columns as tabs.
 */
export function boardColumns(
  board: ReadyBoard,
  actions: DealActions,
  canCreate: boolean,
): ColumnSpec[] {
  const colors = stageColors(actions.stages);

  return [
    ...board.stages.map((s) => ({
      key: s.id,
      dropId: `stage:${s.id}`,
      name: s.name,
      pile: s,
      kind: "live" as const,
      color: colors.get(s.id),
      confirmed: s.followUpOnNeededBy,
      canAdd: canCreate && s.type === "open",
    })),
    ...board.closedStages.map((s) => ({
      key: s.id,
      dropId: `stage:${s.id}`,
      name: s.name,
      pile: s,
      kind: "closed" as const,
      wonStage: s.type === "won" ? s.name : undefined,
      color: colors.get(s.id),
      icon: s.type === "won" ? <CheckCircle2 /> : <XCircle />,
      emptyText:
        s.type === "won"
          ? `Drag a deal here once it's ${s.name.toLowerCase()}.`
          : "Drag a deal here when it's lost. You'll be asked why.",
    })),
    ...(board.archived
      ? [
          {
            key: ARCHIVED_COLUMN,
            dropId: "archive",
            name: "Archived",
            pile: board.archived,
            kind: "archived" as const,
            color: ARCHIVED_COLOR,
            icon: <Archive />,
            emptyText:
              "Drag a deal here to take it off the board without closing it.",
          },
        ]
      : []),
  ];
}

export function PipelineBoard({
  board,
  actions,
  canMove,
  canCreate,
  onAdd,
  onLoadMore,
  loadingMore,
  editing,
  narrowed,
}: Props) {
  const [active, setActive] = useState<Deal | null>(null);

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
    !narrowed &&
    board.summary.openCount === 0 &&
    board.stages.every((s) => !s.count);

  const columns = boardColumns(board, actions, canCreate);

  const onDragStart = (e: DragStartEvent) =>
    setActive((e.active.data.current?.deal as Deal) ?? null);

  const onDragEnd = (e: DragEndEvent) => {
    setActive(null);
    const deal = e.active.data.current?.deal as Deal | undefined;
    const overId = e.over?.id ? String(e.over.id) : null;
    if (!deal || !overId) return;

    if (overId === "archive") return actions.archive(deal);
    const [, stageId] = overId.split(":");
    if (stageId) actions.requestMove(deal, stageId);
  };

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
      {/* From md up the board is exactly as tall as the room it's given
          and each column scrolls its own cards, so the stage names and
          the sideways scrollbar stay in view however long a column gets. */}
      <div className="overflow-x-auto pb-1 md:h-full">
        <div
          className="grid gap-2.5 md:h-full"
          style={{
            // Wide enough for a customer and product name to read in full;
            // the board scrolls sideways rather than squeeze the columns.
            gridTemplateColumns: `repeat(${columns.length}, minmax(300px, 1fr))`,
            minWidth: columns.length * 310,
          }}
        >
          {columns.map((col, i) => (
            <Column
              key={col.key}
              spec={col}
              actions={actions}
              emptyHint={i === 0 && boardEmpty}
              canMove={canMove}
              canCreate={canCreate}
              onAdd={onAdd}
              onLoadMore={onLoadMore}
              loadingMore={loadingMore === col.key}
              editing={editing}
            />
          ))}
        </div>
      </div>

      <DragOverlay dropAnimation={null}>
        {active ? (
          <DealCardBody
            deal={active}
            wonStage={columns.find((c) => c.key === active.stageId)?.wonStage}
            lifted
          />
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}

function Column({
  spec,
  actions,
  emptyHint,
  canMove,
  canCreate,
  onAdd,
  onLoadMore,
  loadingMore,
  editing,
}: {
  spec: ColumnSpec;
  actions: DealActions;
  emptyHint?: boolean;
  canMove: boolean;
  canCreate: boolean;
  onAdd: (stageId: string) => void;
  onLoadMore: (columnKey: string) => void;
  loadingMore: boolean;
  editing?: StageEditing;
}) {
  const { wholeFromMinor } = useFormatMoney();
  const { setNodeRef, isOver } = useDroppable({ id: spec.dropId });
  const { pile } = spec;
  // The stage behind the column, with all its deals counted; the
  // archived column has none.
  const stage =
    spec.kind === "archived"
      ? undefined
      : editing?.stages.find((s) => s.id === spec.key);
  const [renaming, setRenaming] = useState(false);

  const rename = (raw: string) => {
    setRenaming(false);
    const name = raw.trim();
    if (!stage || !name || name === stage.name) return;
    editing?.mutations.updateStage.mutate({
      stageId: stage.id,
      patch: { name },
    });
  };

  return (
    <section
      ref={setNodeRef}
      aria-label={spec.name}
      className={cn(
        "flex min-h-[300px] flex-col overflow-hidden rounded-[10px] bg-muted transition-shadow md:h-full md:min-h-0 dark:bg-background",
        isOver && "ring-[1.5px] ring-primary ring-inset",
      )}
    >
      {spec.color && (
        <div aria-hidden className={cn("h-[3px] shrink-0", spec.color)} />
      )}
      <div className="flex items-start justify-between gap-2 border-b px-3 pt-2.5 pb-2.5">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            {spec.icon && (
              <span
                aria-hidden
                className="text-muted-foreground [&_svg]:size-3.5"
              >
                {spec.icon}
              </span>
            )}
            {renaming && stage ? (
              <input
                autoFocus
                aria-label={`Rename ${stage.name}`}
                defaultValue={stage.name}
                maxLength={60}
                onFocus={(e) => e.currentTarget.select()}
                onBlur={(e) => rename(e.currentTarget.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") e.currentTarget.blur();
                  if (e.key === "Escape") setRenaming(false);
                }}
                className="h-7 w-full min-w-0 rounded-md border border-primary bg-background px-2 text-sm font-semibold outline-none"
              />
            ) : (
              <>
                <span className="truncate text-sm font-semibold">
                  {spec.name}
                </span>
                <span className="text-[13.5px] text-muted-foreground tabular-nums">
                  {pile.count}
                </span>
              </>
            )}
          </div>
          <div className="mt-0.5 text-[13.5px] text-muted-foreground tabular-nums">
            {wholeFromMinor(pile.totalMinor)}
          </div>
        </div>
        <span className="flex shrink-0 items-center">
          {stage && editing && !renaming && (
            <StageMenu
              stage={stage}
              stages={editing.stages}
              mutations={editing.mutations}
              dealsPreview={pile.deals}
              onRename={() => setRenaming(true)}
            />
          )}
          {spec.canAdd && (
            <button
              type="button"
              aria-label={`Add a deal to ${spec.name}`}
              onClick={() => onAdd(spec.key)}
              className="inline-flex size-[26px] items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-background hover:text-foreground"
            >
              <Plus className="size-3.5" />
            </button>
          )}
        </span>
      </div>

      <div className="flex flex-col gap-2 p-2 md:min-h-0 md:flex-1 md:overflow-y-auto">
        {emptyHint && (
          <div className="rounded-lg border border-dashed px-3 py-4 text-[14px] text-muted-foreground">
            No deals yet.
            {canCreate && (
              <>
                {" "}
                Press{" "}
                <kbd className="rounded border bg-background px-1 font-sans text-[12px]">
                  N
                </kbd>{" "}
                or{" "}
                <button
                  type="button"
                  onClick={() => onAdd(spec.key)}
                  className="font-semibold text-primary hover:underline"
                >
                  add one here
                </button>
                .
              </>
            )}
          </div>
        )}

        {spec.emptyText && pile.count === 0 && (
          <p className="rounded-lg border border-dashed px-3 py-4 text-[14px] text-muted-foreground">
            {spec.emptyText}
          </p>
        )}

        {pile.deals.map((deal) => (
          <DealCard
            key={deal.id}
            deal={deal}
            // A closed deal's needed-by date no longer needs watching.
            confirmed={spec.kind === "live" ? spec.confirmed : true}
            wonStage={spec.wonStage}
            // An archived deal comes back with Restore, not a drag.
            disabled={!canMove || spec.kind === "archived"}
            archived={spec.kind === "archived"}
            actions={canMove ? actions : undefined}
          />
        ))}

        {pile.hasMore && (
          <Button
            variant="ghost"
            size="sm"
            className="text-muted-foreground"
            onClick={() => onLoadMore(spec.key)}
            isLoading={loadingMore}
          >
            Show {Math.min(25, pile.count - pile.deals.length)} more
          </Button>
        )}
      </div>
    </section>
  );
}
