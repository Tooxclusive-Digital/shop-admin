import { CalendarDays, CheckCircle2, Clock } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  followUpState,
  formatDay,
  formatShortDay,
  lagosDayOf,
  lagosToday,
} from "../utils/follow-up-dates";

/**
 * When a deal's next step is due, on its card: red when overdue, with an
 * orange dot when it's today. Nothing for a deal with no follow-up.
 */
export function FollowUpDay({
  at,
  className,
}: {
  at: string | null;
  className?: string;
}) {
  const due = followUpState(at, lagosToday());
  if (!due) return null;

  return (
    <span
      className={cn(
        "inline-flex min-w-0 items-center gap-1.5",
        due.kind === "overdue"
          ? "font-semibold text-destructive"
          : due.kind === "today"
            ? "font-semibold text-foreground"
            : "text-muted-foreground",
        className,
      )}
    >
      {due.kind === "overdue" ? (
        <Clock className="size-[13px] shrink-0" aria-hidden />
      ) : due.kind === "today" ? (
        <span
          aria-hidden
          className="size-[7px] shrink-0 rounded-full bg-orange-500 dark:bg-orange-400"
        />
      ) : (
        <CalendarDays className="size-[13px] shrink-0" aria-hidden />
      )}
      <span className="truncate">{due.label}</span>
    </span>
  );
}

/** When a won deal got there, in its stage's own word: "Delivered 12 Dec". */
export function WonDay({
  stage,
  at,
  className,
}: {
  stage: string;
  at: string;
  className?: string;
}) {
  const day = lagosDayOf(at);
  return (
    <span
      title={`${stage} on ${formatDay(day)}`}
      className={cn(
        "inline-flex min-w-0 items-center gap-1.5 text-muted-foreground",
        className,
      )}
    >
      <CheckCircle2 className="size-[13px] shrink-0" aria-hidden />
      <span className="truncate">
        {stage} {formatShortDay(day)}
      </span>
    </span>
  );
}
