"use client";

import { useId, useState } from "react";
import { ListFilter } from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { SOURCE_LABELS } from "../config/pipeline-labels";
import type { BoardSort, DealSource, Stage } from "../types/pipeline.type";
import { ALL_MONTHS, monthLabel, shiftMonth, thisMonth } from "../utils/months";

export const ANY = "all";
export const ARCHIVED = "archived";

export const SORT_LABELS: Record<BoardSort, string> = {
  next_follow_up: "Next follow-up",
  value: "Value",
  newest: "Newest",
  needed_by: "Needed by",
};

export type Whose = "mine" | "everyone";

/** How many months back "Opened" lists. */
const MENU_MONTHS = 12;

type Props = {
  view: "board" | "list";
  /** Null for someone who only ever sees their own deals: no choice. */
  whose: Whose | null;
  onWhose: (whose: Whose) => void;
  /** YYYY-MM the deals were opened in, or ALL_MONTHS. */
  month: string;
  onMonth: (month: string) => void;
  source: DealSource | typeof ANY;
  onSource: (s: DealSource | typeof ANY) => void;
  /** Board only; the list sorts by its column headings. */
  sort: BoardSort;
  onSort: (sort: BoardSort) => void;
  /** List only: a stage id, "all" or "archived". */
  stage: string;
  stages: Stage[];
  onStage: (stage: string) => void;
  onClear: () => void;
  className?: string;
};

/**
 * Every way to narrow or order the deals, behind one button: whose, when
 * they were opened, where they came from, and the order. The button
 * counts the filters in force; the order isn't one.
 */
export function FilterMenu({
  view,
  whose,
  onWhose,
  month,
  onMonth,
  source,
  onSource,
  sort,
  onSort,
  stage,
  stages,
  onStage,
  onClear,
  className,
}: Props) {
  const [open, setOpen] = useState(false);
  const live = stages.filter((s) => s.type === "open" || s.type === "on_hold");
  const closed = stages.filter((s) => s.type === "won" || s.type === "lost");

  const current = thisMonth();
  const months = Array.from({ length: MENU_MONTHS }, (_, i) =>
    shiftMonth(current, -i),
  );
  // A link to an older month still shows which one it is.
  if (month !== ALL_MONTHS && !months.includes(month)) months.push(month);

  const active =
    (whose === "mine" ? 1 : 0) +
    (month !== ALL_MONTHS ? 1 : 0) +
    (source !== ANY ? 1 : 0) +
    (view === "list" && stage !== ANY ? 1 : 0);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          aria-label={active ? `Filter, ${active} on` : "Filter"}
          className={className}
        >
          <ListFilter />
          <span className="max-md:hidden">Filter</span>
          {active > 0 && <Badge variant="count">{active}</Badge>}
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        sideOffset={6}
        collisionPadding={12}
        aria-label="Filter deals"
        className="flex w-[260px] flex-col gap-3 p-3.5"
      >
        {whose && (
          <Field
            label="Whose deals"
            value={whose}
            onChange={(v) => onWhose(v as Whose)}
            options={[
              { value: "everyone", label: "Everyone" },
              { value: "mine", label: "Mine" },
            ]}
          />
        )}
        <Field
          label="Opened"
          value={month}
          onChange={onMonth}
          options={[
            { value: ALL_MONTHS, label: "Any time" },
            ...months.map((m) => ({
              value: m,
              label: m === current ? "This month" : monthLabel(m),
            })),
          ]}
        />
        <Field
          label="Source"
          value={source}
          onChange={(v) => onSource(v as DealSource | typeof ANY)}
          options={[
            { value: ANY, label: "Any source" },
            ...(Object.keys(SOURCE_LABELS) as DealSource[]).map((s) => ({
              value: s,
              label: SOURCE_LABELS[s],
            })),
          ]}
        />
        {view === "board" ? (
          <Field
            label="Sort by"
            value={sort}
            onChange={(v) => onSort(v as BoardSort)}
            options={(Object.keys(SORT_LABELS) as BoardSort[]).map((k) => ({
              value: k,
              label: SORT_LABELS[k],
            }))}
          />
        ) : (
          <Field
            label="Stage"
            value={stage}
            onChange={onStage}
            options={[
              { value: ANY, label: "Every open stage" },
              ...[...live, ...closed].map((s) => ({
                value: s.id,
                label: s.name,
              })),
              { value: ARCHIVED, label: "Archived" },
            ]}
          />
        )}
        <div className="flex items-center justify-between gap-2 pt-0.5">
          <button
            type="button"
            onClick={onClear}
            className={cn(
              "rounded text-sm font-semibold text-primary outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring",
              !active && "invisible",
            )}
          >
            Clear filters
          </button>
          <Button variant="outline" onClick={() => setOpen(false)}>
            Done
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}

function Field({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
}) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-[13.5px] text-muted-foreground">
        {label}
      </label>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger id={id} className="px-3">
          <SelectValue />
        </SelectTrigger>
        <SelectContent className="max-h-72">
          {options.map((o) => (
            <SelectItem key={o.value} value={o.value}>
              {o.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
