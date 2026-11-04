"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { CalendarDays, Clock, Flag, PauseCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/shared/ui/button";
import { useFormatMoney } from "@/shared/utils/format-money";
import { onHoldLabel } from "../config/pipeline-labels";
import type { Board, DealCard as Deal } from "../types/pipeline.type";
import {
  daysBetween,
  daysSince,
  followUpState,
  formatShortDay,
  lagosToday,
} from "../utils/follow-up-dates";
import type { DealActions } from "./deal-actions";
import { DealActionSheet } from "./deal-action-sheet";
import { initials } from "./deal-card";
import { boardColumns, type ColumnSpec } from "./pipeline-board";

type ReadyBoard = Extract<Board, { isSetUp: true }>;

/** Long enough not to fire on a tap or the start of a scroll. */
const HOLD_MS = 450;
const STALE_AFTER_DAYS = 7;
const NEEDED_BY_WARNING_DAYS = 7;

/**
 * The board at phone width, as in the approved mockup: the stages as tabs
 * along the top, one stage's deals below, and press-and-hold on a deal
 * for the sheet that moves it, since columns can't be dragged between
 * on a phone.
 */
export function PhoneBoard({
  board,
  actions,
  canMove,
  onLoadMore,
  loadingMore,
}: {
  board: ReadyBoard;
  actions: DealActions;
  canMove: boolean;
  onLoadMore: (columnKey: string) => void;
  loadingMore: string | null;
}) {
  const { wholeFromMinor } = useFormatMoney();
  const columns = boardColumns(board, actions, false);
  const [picked, setPicked] = useState<string | null>(null);
  // The first stage until one is picked; a removed stage falls back too.
  const current = columns.find((c) => c.key === picked) ?? columns[0];
  const [held, setHeld] = useState<Deal | null>(null);

  // Keep the picked tab in view when the row is wider than the phone.
  const tabsRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    tabsRef.current
      ?.querySelector<HTMLElement>('[aria-selected="true"]')
      ?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [current?.key]);

  if (!current) return null;
  const { pile } = current;

  return (
    <div>
      <div
        ref={tabsRef}
        role="tablist"
        aria-label="Stages"
        className="no-scrollbar -mx-3 flex gap-1.5 overflow-x-auto px-3 pb-3 sm:-mx-5 sm:px-5"
      >
        {columns.map((c) => {
          const selected = c.key === current.key;
          return (
            <button
              key={c.key}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setPicked(c.key)}
              className={cn(
                "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border px-3 text-[13px] font-medium transition-colors",
                selected
                  ? "border-primary bg-primary font-semibold text-primary-foreground"
                  : "bg-background text-foreground",
              )}
            >
              {c.color && (
                <span
                  aria-hidden
                  className={cn("size-2 shrink-0 rounded-full", c.color)}
                />
              )}
              {c.name}
              <span
                className={cn(
                  "tabular-nums",
                  selected
                    ? "text-primary-foreground/80"
                    : "text-muted-foreground",
                )}
              >
                {c.pile.count}
              </span>
            </button>
          );
        })}
      </div>

      <section
        role="tabpanel"
        aria-label={current.name}
        className="-mx-3 border-t bg-muted px-3 pb-4 sm:-mx-5 sm:px-5 dark:bg-background"
      >
        <div className="flex items-baseline justify-between px-0.5 pt-3 pb-2.5">
          <span className="text-[13.5px] font-semibold">{current.name}</span>
          <span className="text-[13px] text-muted-foreground tabular-nums">
            {wholeFromMinor(pile.totalMinor, board.currency)}
          </span>
        </div>

        <div className="flex flex-col gap-2">
          {pile.deals.map((deal) => (
            <PhoneDealCard
              key={deal.id}
              deal={deal}
              column={current}
              onHold={canMove ? () => setHeld(deal) : undefined}
            />
          ))}
        </div>

        {pile.count === 0 && (
          <p className="rounded-[10px] border border-dashed bg-background px-4 py-5 text-center text-[13px] text-muted-foreground">
            Nothing in {current.name} yet.
          </p>
        )}

        {pile.hasMore && (
          <Button
            variant="ghost"
            size="sm"
            className="mt-2 w-full text-muted-foreground"
            onClick={() => onLoadMore(current.key)}
            isLoading={loadingMore === current.key}
          >
            Show {Math.min(25, pile.count - pile.deals.length)} more
          </Button>
        )}

        {canMove && pile.deals.length > 0 && (
          <p className="mt-3.5 text-center text-[12.5px] text-muted-foreground">
            Press and hold a deal to move it to another stage
          </p>
        )}
      </section>

      <DealActionSheet
        deal={held}
        archived={current.kind === "archived"}
        actions={actions}
        onClose={() => setHeld(null)}
      />
    </div>
  );
}

function PhoneDealCard({
  deal,
  column,
  onHold,
}: {
  deal: Deal;
  column: ColumnSpec;
  onHold?: () => void;
}) {
  const { wholeFromMinor } = useFormatMoney();
  const { pressing, ...holdHandlers } = useHold(onHold);
  const today = lagosToday();
  const fu = followUpState(deal.nextFollowUpAt, today);
  const inStage = daysSince(deal.stageEnteredAt, today);
  const neededIn = deal.neededBy ? daysBetween(today, deal.neededBy) : null;
  const neededSoon =
    column.kind === "live" &&
    !column.confirmed &&
    neededIn !== null &&
    neededIn >= 0 &&
    neededIn <= NEEDED_BY_WARNING_DAYS;
  const holdReason = onHoldLabel(deal.onHoldReason);

  return (
    <Link
      href={`/sales/pipeline/${deal.id}`}
      {...holdHandlers}
      className={cn(
        "block rounded-[10px] border bg-background px-3.5 py-3 transition-transform select-none [-webkit-touch-callout:none] dark:bg-muted",
        pressing && "scale-[0.98]",
      )}
    >
      <div className="flex justify-between gap-2">
        <span className="min-w-0 truncate text-[14.5px] font-semibold">
          {deal.customer.name}
        </span>
        <span className="shrink-0 text-[13px] font-semibold tabular-nums">
          {wholeFromMinor(deal.valueMinor, deal.currency)}
        </span>
      </div>
      <div className="mt-0.5 truncate text-[13px] text-muted-foreground">
        {deal.title}
      </div>

      {deal.neededBy && (
        <div
          className={cn(
            "mt-2 flex items-center gap-1.5 text-[12.5px]",
            neededSoon
              ? "font-semibold text-amber-700 dark:text-amber-400"
              : "text-muted-foreground",
          )}
        >
          <Flag className="size-3" aria-hidden />
          Needed by {formatShortDay(deal.neededBy, today)}
        </div>
      )}
      {holdReason && (
        <div className="mt-2 flex items-center gap-1.5 text-[12.5px] text-muted-foreground">
          <PauseCircle className="size-3" aria-hidden />
          {holdReason}
        </div>
      )}

      <div className="mt-2.5 flex items-center gap-1.5">
        {fu?.kind === "overdue" && (
          <span className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-destructive">
            <Clock className="size-[13px]" aria-hidden />
            {fu.label}
          </span>
        )}
        {fu?.kind === "today" && (
          <span className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold">
            <span className="size-[7px] rounded-full bg-orange-500 dark:bg-orange-400" />
            Today
          </span>
        )}
        {fu?.kind === "upcoming" && (
          <span className="inline-flex items-center gap-1.5 text-[12.5px] text-muted-foreground">
            <CalendarDays className="size-[13px]" aria-hidden />
            {fu.label}
          </span>
        )}
        <span className="flex-1" />
        {column.kind === "live" && inStage >= STALE_AFTER_DAYS && (
          <span className="text-xs text-muted-foreground tabular-nums">
            {inStage}d
          </span>
        )}
        <span
          title={deal.owner?.name ?? "Nobody yet"}
          className={cn(
            "inline-flex size-6 items-center justify-center rounded-full text-[10px] font-semibold",
            deal.owner
              ? "bg-secondary"
              : "border border-dashed text-muted-foreground",
          )}
        >
          {deal.owner ? initials(deal.owner.name) : "?"}
        </span>
      </div>
    </Link>
  );
}

/**
 * Press and hold: fires after HOLD_MS unless the finger moves (a scroll)
 * or lifts first, and swallows the click that follows, so holding a card
 * doesn't also open it.
 */
function useHold(onHold?: () => void) {
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const start = useRef<{ x: number; y: number } | null>(null);
  const fired = useRef(false);
  const [pressing, setPressing] = useState(false);

  const cancel = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    start.current = null;
    setPressing(false);
  };
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  if (!onHold) return { pressing: false };

  return {
    pressing,
    onPointerDown: (e: React.PointerEvent) => {
      if (e.button !== 0) return;
      fired.current = false;
      start.current = { x: e.clientX, y: e.clientY };
      setPressing(true);
      timer.current = setTimeout(() => {
        fired.current = true;
        setPressing(false);
        navigator.vibrate?.(10);
        onHold();
      }, HOLD_MS);
    },
    onPointerMove: (e: React.PointerEvent) => {
      if (!start.current) return;
      const moved =
        Math.abs(e.clientX - start.current.x) +
        Math.abs(e.clientY - start.current.y);
      if (moved > 8) cancel();
    },
    onPointerUp: cancel,
    onPointerCancel: cancel,
    onPointerLeave: cancel,
    onClick: (e: React.MouseEvent) => {
      if (fired.current) {
        e.preventDefault();
        fired.current = false;
      }
    },
    // The phone's own long-press menu (copy link, open in new tab).
    onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
  };
}
