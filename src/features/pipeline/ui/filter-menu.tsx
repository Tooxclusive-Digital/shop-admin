"use client";

import { ListFilter } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/shared/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/shared/ui/tooltip";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import { SOURCE_LABELS } from "../config/pipeline-labels";
import type {
  BoardSort,
  DealSource,
  FollowUpFilter,
  Stage,
} from "../types/pipeline.type";

export const ANY = "all";
export const ARCHIVED = "archived";

export const SORT_LABELS: Record<BoardSort, string> = {
  next_follow_up: "Next follow-up",
  value: "Value",
  newest: "Newest",
  needed_by: "Needed by",
};

export const FOLLOW_UP_LABELS: Record<FollowUpFilter, string> = {
  overdue: "Overdue",
  today: "Due today",
  upcoming: "Upcoming",
};

type Props = {
  view: "board" | "list";
  /** Board only; the list sorts by its column headings. */
  sort: BoardSort;
  onSort: (sort: BoardSort) => void;
  /** Won, lost and archived deals have no follow-ups to filter by. */
  followUpApplies: boolean;
  followUp: FollowUpFilter | typeof ANY;
  onFollowUp: (f: FollowUpFilter | typeof ANY) => void;
  source: DealSource | typeof ANY;
  onSource: (s: DealSource | typeof ANY) => void;
  /** List only: a stage id, "all" or "archived". */
  stage: string;
  stages: Stage[];
  onStage: (stage: string) => void;
  className?: string;
};

/**
 * Every way to narrow or order the deals, behind one button, so the
 * toolbar stays quiet. The menu stays open while choices are made; the
 * button counts the filters in force.
 */
export function FilterMenu({
  view,
  sort,
  onSort,
  followUpApplies,
  followUp,
  onFollowUp,
  source,
  onSource,
  stage,
  stages,
  onStage,
  className,
}: Props) {
  const live = stages.filter((s) => s.type === "open" || s.type === "on_hold");
  const closed = stages.filter((s) => s.type === "won" || s.type === "lost");
  const stageLabel =
    stage === ANY
      ? "Every open stage"
      : stage === ARCHIVED
        ? "Archived"
        : (stages.find((s) => s.id === stage)?.name ?? "Every open stage");

  const active =
    (source !== ANY ? 1 : 0) +
    (followUpApplies && followUp !== ANY ? 1 : 0) +
    (view === "list" && stage !== ANY ? 1 : 0);

  const clear = () => {
    onSource(ANY);
    onFollowUp(ANY);
    if (view === "list") onStage(ANY);
  };

  // Picking one thing shouldn't close the menu on the next.
  const keepOpen = (e: Event) => e.preventDefault();

  return (
    <DropdownMenu>
      {/* An icon, with what it does in a tooltip; the badge counts the
          filters in force. */}
      <Tooltip>
        <TooltipTrigger asChild>
          <DropdownMenuTrigger asChild>
            <Button
              variant="outline"
              size="icon"
              aria-label={
                (view === "board" ? "Filter and sort" : "Filter") +
                (active ? `, ${active} on` : "")
              }
              className={cn("relative size-[38px]", className)}
            >
              <ListFilter />
              {active > 0 && (
                <span className="absolute -top-1.5 -right-1.5 inline-flex size-[18px] items-center justify-center rounded-full bg-primary text-[12px] font-semibold text-primary-foreground tabular-nums ring-2 ring-background">
                  {active}
                </span>
              )}
            </Button>
          </DropdownMenuTrigger>
        </TooltipTrigger>
        <TooltipContent side="bottom" sideOffset={6}>
          {view === "board" ? "Filter & sort" : "Filter"}
        </TooltipContent>
      </Tooltip>
      <DropdownMenuContent align="start" className="w-60">
        {view === "board" ? (
          <>
            <DropdownMenuLabel className="text-xs text-muted-foreground">
              Sort by
            </DropdownMenuLabel>
            <DropdownMenuRadioGroup
              value={sort}
              onValueChange={(v) => onSort(v as BoardSort)}
            >
              {(Object.keys(SORT_LABELS) as BoardSort[]).map((k) => (
                <DropdownMenuRadioItem key={k} value={k} onSelect={keepOpen}>
                  {SORT_LABELS[k]}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </>
        ) : (
          <DropdownMenuSub>
            <DropdownMenuSubTrigger>
              Stage
              <span className="ml-auto truncate pl-3 text-xs text-muted-foreground">
                {stageLabel}
              </span>
            </DropdownMenuSubTrigger>
            <DropdownMenuSubContent className="w-52">
              <DropdownMenuRadioGroup value={stage} onValueChange={onStage}>
                <DropdownMenuRadioItem value={ANY} onSelect={keepOpen}>
                  Every open stage
                </DropdownMenuRadioItem>
                {live.map((s) => (
                  <DropdownMenuRadioItem
                    key={s.id}
                    value={s.id}
                    onSelect={keepOpen}
                  >
                    {s.name}
                  </DropdownMenuRadioItem>
                ))}
                <DropdownMenuSeparator />
                {closed.map((s) => (
                  <DropdownMenuRadioItem
                    key={s.id}
                    value={s.id}
                    onSelect={keepOpen}
                  >
                    {s.name}
                  </DropdownMenuRadioItem>
                ))}
                <DropdownMenuRadioItem value={ARCHIVED} onSelect={keepOpen}>
                  Archived
                </DropdownMenuRadioItem>
              </DropdownMenuRadioGroup>
            </DropdownMenuSubContent>
          </DropdownMenuSub>
        )}

        {followUpApplies && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuLabel className="text-xs text-muted-foreground">
              Follow-up
            </DropdownMenuLabel>
            <DropdownMenuRadioGroup
              value={followUp}
              onValueChange={(v) =>
                onFollowUp(v as FollowUpFilter | typeof ANY)
              }
            >
              <DropdownMenuRadioItem value={ANY} onSelect={keepOpen}>
                Any
              </DropdownMenuRadioItem>
              {(Object.keys(FOLLOW_UP_LABELS) as FollowUpFilter[]).map((f) => (
                <DropdownMenuRadioItem key={f} value={f} onSelect={keepOpen}>
                  {FOLLOW_UP_LABELS[f]}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </>
        )}

        <DropdownMenuSeparator />
        <DropdownMenuSub>
          <DropdownMenuSubTrigger>
            Source
            <span className="ml-auto truncate pl-3 text-xs text-muted-foreground">
              {source === ANY ? "Any" : SOURCE_LABELS[source]}
            </span>
          </DropdownMenuSubTrigger>
          <DropdownMenuSubContent className="w-44">
            <DropdownMenuRadioGroup
              value={source}
              onValueChange={(v) => onSource(v as DealSource | typeof ANY)}
            >
              <DropdownMenuRadioItem value={ANY} onSelect={keepOpen}>
                Any source
              </DropdownMenuRadioItem>
              {(Object.keys(SOURCE_LABELS) as DealSource[]).map((s) => (
                <DropdownMenuRadioItem key={s} value={s} onSelect={keepOpen}>
                  {SOURCE_LABELS[s]}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </DropdownMenuSubContent>
        </DropdownMenuSub>

        {active > 0 && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onSelect={clear}
              className="font-semibold text-primary focus:text-primary"
            >
              Clear filters
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
