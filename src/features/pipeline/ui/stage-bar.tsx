"use client";

import { useEffect, useRef } from "react";
import { PauseCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Stage } from "../types/pipeline.type";
import { stageColors, stageFill } from "../config/stage-colors";

type Props = {
  stages: Stage[];
  currentStageId: string;
  disabled?: boolean;
  onPick: (stage: Stage) => void;
};

/**
 * The open stages as one chevron bar, ending at the won stage (Delivered,
 * say): where the deal has been, where it is, what's next. Clicking a
 * stage moves the deal there, through the same rules as the board; the
 * last one is the same as Mark won. On hold sits beside it, not in the
 * flow, and lost stays a button. On a phone the stages keep their full
 * names and the bar scrolls sideways, starting at the current one.
 */
export function StageBar({ stages, currentStageId, disabled, onPick }: Props) {
  const won = stages.find((s) => s.type === "won");
  const flow = [
    ...stages.filter((s) => s.type === "open"),
    ...(won ? [won] : []),
  ];
  const onHold = stages.find((s) => s.type === "on_hold");
  const currentIndex = flow.findIndex((s) => s.id === currentStageId);
  // The current stage's own colour, as on its board column.
  const fill = stageFill(stageColors(stages).get(currentStageId));
  const isOnHold = onHold?.id === currentStageId;

  const barRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const bar = barRef.current;
    const here = bar?.querySelector<HTMLElement>('[aria-current="step"]');
    if (bar && here && bar.scrollWidth > bar.clientWidth) {
      bar.scrollLeft = here.offsetLeft - 12;
    }
  }, [currentStageId]);

  return (
    <div className="flex flex-wrap items-center gap-2.5">
      <div
        ref={barRef}
        role="group"
        aria-label="Stage"
        className="no-scrollbar relative flex min-w-0 flex-[1_1_560px] gap-[3px] overflow-x-auto"
      >
        {flow.map((s, i) => {
          const first = i === 0;
          const last = i === flow.length - 1;
          const current = s.id === currentStageId;
          const done = currentIndex > -1 && i < currentIndex;
          return (
            <button
              key={s.id}
              type="button"
              disabled={disabled || current}
              aria-current={current ? "step" : undefined}
              onClick={() => onPick(s)}
              title={current ? undefined : `Move to ${s.name}`}
              className={cn(
                "h-9 min-w-0 flex-1 truncate px-3.5 text-[14px] transition-colors disabled:cursor-default max-md:flex-none",
                first ? "rounded-l-lg pl-3" : "pl-[18px]",
                last && "rounded-r-lg",
                current
                  ? cn("font-semibold", fill.current)
                  : done
                    ? cn("font-semibold hover:brightness-95", fill.passed)
                    : "bg-muted font-medium text-foreground/75 hover:bg-secondary",
              )}
              style={{
                clipPath: last
                  ? first
                    ? undefined
                    : "polygon(0 0, 100% 0, 100% 100%, 0 100%, 10px 50%)"
                  : first
                    ? "polygon(0 0, calc(100% - 10px) 0, 100% 50%, calc(100% - 10px) 100%, 0 100%)"
                    : "polygon(0 0, calc(100% - 10px) 0, 100% 50%, calc(100% - 10px) 100%, 0 100%, 10px 50%)",
              }}
            >
              {s.name}
            </button>
          );
        })}
      </div>
      {onHold && (
        <button
          type="button"
          disabled={disabled || isOnHold}
          aria-pressed={isOnHold}
          onClick={() => onPick(onHold)}
          className={cn(
            "inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-[14px] font-semibold transition-colors disabled:cursor-default",
            isOnHold
              ? "border-primary bg-primary/10 text-primary"
              : "bg-background hover:bg-muted",
          )}
        >
          <PauseCircle className="size-3.5" aria-hidden />
          {onHold.name}
        </button>
      )}
    </div>
  );
}
