"use client";

import { cn } from "@/lib/utils";
import { colorsInOrder } from "../config/stage-colors";
import type { PipelineTemplate } from "../types/pipeline.type";

/** A template as a choice, its stages shown in their colours. */
export function TemplateCard({
  template,
  picked,
  onPick,
}: {
  template: PipelineTemplate;
  picked: boolean;
  onPick: () => void;
}) {
  const colors = colorsInOrder(template.stages.map((s) => s.type));
  return (
    <button
      type="button"
      role="radio"
      aria-checked={picked}
      onClick={onPick}
      className={cn(
        "flex flex-col items-stretch rounded-[10px] border bg-background px-4 py-3.5 text-left transition-colors",
        picked
          ? "border-primary ring-[3px] ring-primary/15"
          : "hover:border-muted-foreground/40",
      )}
    >
      <span className="flex items-center gap-2.5">
        <span
          aria-hidden
          className={cn(
            "inline-flex size-[18px] shrink-0 items-center justify-center rounded-full",
            picked ? "bg-primary" : "border-[1.5px] border-input",
          )}
        >
          {picked && <span className="size-2 rounded-full bg-white" />}
        </span>
        <span className="text-[14.5px] font-semibold">{template.name}</span>
      </span>
      <span className="mt-2.5 flex flex-wrap gap-1.5">
        {template.stages.map((s, i) => (
          <span
            key={s.name}
            className="inline-flex h-[26px] items-center gap-1.5 rounded-md bg-muted px-2 text-[12.5px]"
          >
            <span
              aria-hidden
              className={cn("size-[7px] rounded-full", colors[i])}
            />
            {s.name}
          </span>
        ))}
      </span>
    </button>
  );
}
