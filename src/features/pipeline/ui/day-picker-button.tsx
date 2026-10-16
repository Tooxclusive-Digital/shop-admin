"use client";

import { useState } from "react";
import { CalendarDays } from "lucide-react";
import { Calendar } from "@/shared/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/ui/popover";
import { cn } from "@/lib/utils";
import { formatDay, lagosToday } from "../utils/follow-up-dates";

type Props = {
  /** YYYY-MM-DD, or null for none picked yet. */
  value: string | null;
  onChange: (day: string) => void;
  /** Earliest pickable day; follow-ups can't be in the past. */
  fromDay?: string | null;
  /** Latest pickable day, if there is one. */
  untilDay?: string | null;
  placeholder?: string;
  id?: string;
  className?: string;
  disabled?: boolean;
  /** For an icon-only trigger. */
  ariaLabel?: string;
};

const toDay = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate(),
  ).padStart(2, "0")}`;
const fromDayString = (day: string) => {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(y, m - 1, d);
};

/**
 * A day, not a moment. The calendar works in the browser's local dates
 * and hands back YYYY-MM-DD, which the backend reads as that day in Lagos.
 */
export function DayPickerButton({
  value,
  onChange,
  fromDay = lagosToday(),
  untilDay = null,
  placeholder = "Pick a date",
  id,
  className,
  disabled,
  ariaLabel,
}: Props) {
  const [open, setOpen] = useState(false);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          id={id}
          type="button"
          aria-label={ariaLabel}
          disabled={disabled}
          className={cn(
            "inline-flex h-10 items-center gap-2 rounded-md border bg-background px-3 text-[15px] transition-colors hover:bg-muted disabled:opacity-50",
            !value && "text-muted-foreground",
            className,
          )}
        >
          <CalendarDays className="size-4 text-muted-foreground" aria-hidden />
          {value ? formatDay(value) : placeholder}
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <Calendar
          mode="single"
          selected={value ? fromDayString(value) : undefined}
          defaultMonth={value ? fromDayString(value) : undefined}
          disabled={[
            ...(fromDay ? [{ before: fromDayString(fromDay) }] : []),
            ...(untilDay ? [{ after: fromDayString(untilDay) }] : []),
          ]}
          onSelect={(d) => {
            if (!d) return;
            onChange(toDay(d));
            setOpen(false);
          }}
        />
      </PopoverContent>
    </Popover>
  );
}
