"use client";

import { CalendarDays, Clock } from "lucide-react";
import { cn } from "@/lib/utils";
import type { DealCard } from "../types/pipeline.type";
import { followUpState, lagosToday } from "../utils/follow-up-dates";

/**
 * A deal's next step on its card: what to do, when someone wrote it, and
 * the day it's due. Red when overdue, an orange dot when it's today. The
 * words give way to the day when there isn't room for both.
 */
export function NextStep({
  deal,
  className,
}: {
  deal: Pick<DealCard, "nextFollowUpAt" | "nextStep">;
  className?: string;
}) {
  const due = followUpState(deal.nextFollowUpAt, lagosToday());
  if (!due) return null;
  const words = deal.nextStep?.trim();

  return (
    <span className={cn("flex min-w-0 items-center gap-1.5", className)}>
      {due.kind === "overdue" ? (
        <Clock className="size-[13px] shrink-0 text-destructive" aria-hidden />
      ) : due.kind === "today" ? (
        <span
          aria-hidden
          className="mx-[3px] size-[7px] shrink-0 rounded-full bg-orange-500 dark:bg-orange-400"
        />
      ) : (
        <CalendarDays
          className="size-[13px] shrink-0 text-muted-foreground"
          aria-hidden
        />
      )}
      {words && (
        <span title={words} className="min-w-0 truncate text-foreground">
          {words}
        </span>
      )}
      <span
        className={cn(
          "shrink-0",
          due.kind === "overdue"
            ? "font-semibold text-destructive"
            : due.kind === "today"
              ? "font-semibold text-foreground"
              : "text-muted-foreground",
        )}
      >
        {due.label}
      </span>
    </span>
  );
}
