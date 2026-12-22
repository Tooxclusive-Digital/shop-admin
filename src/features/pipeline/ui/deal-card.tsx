"use client";

import Link from "next/link";
import { personTone } from "@/shared/utils/person-tone";
import { useDraggable } from "@dnd-kit/core";
import { CalendarDays, Clock, Flag, PauseCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { useFormatMoney } from "@/shared/utils/format-money";
import { REVEAL_ON_HOVER } from "@/shared/config/reveal-on-hover";
import type { DealCard as Deal } from "../types/pipeline.type";
import { onHoldLabel } from "../config/pipeline-labels";
import { DealMenu, type DealActions } from "./deal-actions";
import {
  daysBetween,
  daysSince,
  followUpState,
  formatShortDay,
  lagosToday,
} from "../utils/follow-up-dates";

/** Days in a stage before the card says how long. */
const STALE_AFTER_DAYS = 7;
/** A needed-by date this close is flagged. */
const NEEDED_BY_WARNING_DAYS = 7;

export function initials(name: string | null | undefined) {
  const parts = (name ?? "").trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "?";
  return (parts[0][0] + (parts[1]?.[0] ?? "")).toUpperCase();
}

type Props = {
  deal: Deal;
  /** Whether the deal's stage counts as confirmed, which silences needed-by. */
  confirmed?: boolean;
  disabled?: boolean;
  /** Given, the card has a "⋯" menu for moving it without a drag. */
  actions?: DealActions;
  /** In the archived column, where the menu offers Restore. */
  archived?: boolean;
};

export function DealCard({
  deal,
  confirmed,
  disabled,
  actions,
  archived,
}: Props) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: deal.id,
    data: { deal },
    disabled,
  });

  return (
    <div
      ref={setNodeRef}
      {...attributes}
      {...listeners}
      data-tour="deal-card"
      className={cn(
        "group relative touch-none rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring",
        // The overlay draws the card under the pointer; the original
        // stays as a dashed outline where it came from.
        isDragging && "opacity-40",
      )}
    >
      <Link
        href={`/sales/pipeline/${deal.id}`}
        draggable={false}
        tabIndex={-1}
        className="block"
      >
        <DealCardBody deal={deal} confirmed={confirmed} dashed={isDragging} />
      </Link>
      {actions && !isDragging && (
        // Shows on hover or focus; always there on a touch screen,
        // which has no hover.
        <DealMenu
          deal={deal}
          actions={actions}
          archived={archived}
          className={cn(
            "absolute top-1.5 right-1.5 bg-card group-focus-within:opacity-100 dark:bg-muted",
            REVEAL_ON_HOVER,
          )}
        />
      )}
    </div>
  );
}

export function DealCardBody({
  deal,
  confirmed,
  dashed,
  lifted,
}: {
  deal: Deal;
  confirmed?: boolean;
  dashed?: boolean;
  lifted?: boolean;
}) {
  const { wholeFromMinor } = useFormatMoney();
  const today = lagosToday();
  const fu = followUpState(deal.nextFollowUpAt, today);
  const inStage = daysSince(deal.stageEnteredAt, today);
  const neededIn = deal.neededBy ? daysBetween(today, deal.neededBy) : null;
  const neededSoon =
    !confirmed &&
    neededIn !== null &&
    neededIn >= 0 &&
    neededIn <= NEEDED_BY_WARNING_DAYS;
  const hold = onHoldLabel(deal.onHoldReason);

  return (
    <div
      className={cn(
        "flex flex-col gap-1.5 rounded-lg border bg-card px-[11px] py-2.5 shadow-xs transition-colors hover:border-muted-foreground/60 dark:bg-muted",
        dashed && "border-dashed shadow-none",
        lifted &&
          "-rotate-2 border-primary shadow-[0_16px_32px_rgba(16,24,40,.18)]",
      )}
    >
      <div className="truncate pr-6 text-sm font-semibold">
        {deal.customer.name}
      </div>
      <div className="-mt-1 truncate text-[13.5px] text-muted-foreground">
        {deal.title}
      </div>

      {deal.neededBy && (
        <div
          className={cn(
            "flex items-center gap-1.5 text-xs",
            neededSoon
              ? "font-semibold text-amber-700 dark:text-amber-400"
              : "text-muted-foreground",
          )}
        >
          <Flag className="size-3" aria-hidden />
          Needed by {formatShortDay(deal.neededBy, today)}
        </div>
      )}
      {hold && (
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <PauseCircle className="size-3" aria-hidden />
          {hold}
        </div>
      )}

      {/* Three lines: who, what, then the value, the follow-up and
          whose it is on one. */}
      <div className="mt-0.5 flex min-w-0 items-center gap-1.5">
        <span className="shrink-0 text-[14px] font-semibold tabular-nums">
          {wholeFromMinor(deal.valueMinor, deal.currency)}
        </span>
        {fu && (
          <span aria-hidden className="text-xs text-muted-foreground">
            ·
          </span>
        )}
        {fu?.kind === "overdue" && (
          <span className="inline-flex min-w-0 items-center gap-1 text-xs font-semibold text-destructive">
            <Clock className="size-[13px] shrink-0" aria-hidden />
            <span className="truncate">{fu.label}</span>
          </span>
        )}
        {fu?.kind === "today" && (
          <span className="inline-flex min-w-0 items-center gap-1.5 text-xs font-semibold">
            <span className="size-[7px] shrink-0 rounded-full bg-orange-500 dark:bg-orange-400" />
            Today
          </span>
        )}
        {fu?.kind === "upcoming" && (
          <span className="inline-flex min-w-0 items-center gap-1 text-xs text-muted-foreground">
            <CalendarDays className="size-[13px] shrink-0" aria-hidden />
            <span className="truncate">{fu.label}</span>
          </span>
        )}
        <span className="flex-1" />
        {inStage >= STALE_AFTER_DAYS && (
          <span
            title={`${inStage} days in this stage`}
            className="shrink-0 text-[12.5px] text-muted-foreground tabular-nums"
          >
            {inStage}d
          </span>
        )}
        {deal.owner ? (
          <span
            title={deal.owner.name}
            className={cn(
              "inline-flex size-[22px] shrink-0 items-center justify-center rounded-full text-[11px] font-semibold",
              personTone(deal.owner.name),
            )}
          >
            {initials(deal.owner.name)}
          </span>
        ) : (
          <span
            title="Nobody yet"
            className="inline-flex size-[22px] shrink-0 items-center justify-center rounded-full border border-dashed text-[11px] text-muted-foreground"
          >
            ?
          </span>
        )}
      </div>
    </div>
  );
}
