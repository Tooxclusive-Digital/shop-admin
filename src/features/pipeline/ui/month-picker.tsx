"use client";

import { Check, ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import { ALL_MONTHS, monthLabel, shiftMonth, thisMonth } from "../utils/months";

/** How many months back the menu lists; the arrows go further. */
const MENU_MONTHS = 12;

/**
 * Which deals the board shows, by the month they were opened: this month
 * to begin with, so a busy pipeline opens on what came in lately. The
 * arrows step a month at a time; the menu jumps, or shows every deal.
 */
export function MonthPicker({
  value,
  onChange,
  className,
}: {
  /** YYYY-MM, or ALL_MONTHS. */
  value: string;
  onChange: (month: string) => void;
  className?: string;
}) {
  const current = thisMonth();
  const all = value === ALL_MONTHS;
  const months = Array.from({ length: MENU_MONTHS }, (_, i) =>
    shiftMonth(current, -i),
  );
  const arrow =
    "inline-flex h-full w-8 shrink-0 items-center justify-center text-muted-foreground transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-40 [&_svg]:size-4";

  return (
    <div
      className={cn(
        "inline-flex h-[38px] items-stretch overflow-hidden rounded-md border bg-background",
        className,
      )}
    >
      {!all && (
        <button
          type="button"
          aria-label="Month before"
          className={cn(arrow, "border-r")}
          onClick={() => onChange(shiftMonth(value, -1))}
        >
          <ChevronLeft />
        </button>
      )}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            className="inline-flex min-w-0 items-center gap-1.5 px-3 text-sm font-semibold whitespace-nowrap transition-colors outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
          >
            {all ? (
              "All deals"
            ) : (
              <>
                <span className="md:hidden">{monthLabel(value, true)}</span>
                <span className="max-md:hidden">{monthLabel(value)}</span>
              </>
            )}
            <ChevronDown className="size-4 shrink-0 text-muted-foreground" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-56">
          {months.map((m) => (
            <Item
              key={m}
              picked={m === value}
              onSelect={() => onChange(m)}
              label={
                m === current
                  ? `This month · ${monthLabel(m, true)}`
                  : monthLabel(m)
              }
            />
          ))}
          <DropdownMenuSeparator />
          <Item
            picked={all}
            onSelect={() => onChange(ALL_MONTHS)}
            label="All deals"
          />
        </DropdownMenuContent>
      </DropdownMenu>
      {!all && (
        <button
          type="button"
          aria-label="Month after"
          className={cn(arrow, "border-l")}
          disabled={value >= current}
          onClick={() => onChange(shiftMonth(value, 1))}
        >
          <ChevronRight />
        </button>
      )}
    </div>
  );
}

function Item({
  picked,
  onSelect,
  label,
}: {
  picked: boolean;
  onSelect: () => void;
  label: string;
}) {
  return (
    <DropdownMenuItem
      onSelect={onSelect}
      className={cn("gap-2.5", picked && "bg-muted")}
    >
      <span className="flex size-4 shrink-0 justify-center text-primary">
        {picked && <Check className="size-4" />}
      </span>
      {label}
    </DropdownMenuItem>
  );
}
