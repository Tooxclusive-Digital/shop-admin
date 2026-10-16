"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { Button } from "@/shared/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";
import { stageColors } from "../config/stage-colors";
import { usePipeline } from "../hooks/use-pipeline";
import type { PipelineSummary, Stage } from "../types/pipeline.type";

type Props = {
  /** The deal being moved; null keeps the dialog closed. */
  deal: { customerName: string; pipelineId: string } | null;
  storeId: string | null;
  pipelines: PipelineSummary[];
  onPick: (stage: Stage) => void;
  onClose: () => void;
};

/**
 * Moves a deal to another of the store's pipelines: pick the pipeline,
 * then where in it. The move then follows the usual rules (a reason for
 * on hold or lost, a date where the stage has no default).
 */
export function MovePipelineDialog(props: Props) {
  return (
    <Dialog open={!!props.deal} onOpenChange={(o) => !o && props.onClose()}>
      <DialogContent className="max-w-[480px] bg-background">
        {props.deal && <MovePipelineForm {...props} deal={props.deal} />}
      </DialogContent>
    </Dialog>
  );
}

function MovePipelineForm({
  deal,
  storeId,
  pipelines,
  onPick,
  onClose,
}: Props & { deal: NonNullable<Props["deal"]> }) {
  const others = pipelines.filter((p) => p.id !== deal.pipelineId);
  const [pipelineId, setPipelineId] = useState(others[0]?.id ?? null);
  const [stageId, setStageId] = useState<string | null>(null);
  const target = usePipeline(storeId, pipelineId);
  const stages = target.data?.isSetUp ? target.data.stages : [];
  const live = stages.filter((s) => s.type === "open" || s.type === "on_hold");
  const colors = stageColors(stages);
  const picked = stages.find((s) => s.id === stageId) ?? live[0] ?? null;

  return (
    <>
      <DialogHeader>
        <DialogTitle>Move to another pipeline</DialogTitle>
        <DialogDescription>{deal.customerName}</DialogDescription>
      </DialogHeader>

      <div className="flex flex-col gap-4 py-3">
        <fieldset>
          <legend className="mb-2 text-sm font-semibold">Pipeline</legend>
          <div className="flex flex-wrap gap-2">
            {others.map((p) => (
              <button
                key={p.id}
                type="button"
                aria-pressed={p.id === pipelineId}
                onClick={() => {
                  setPipelineId(p.id);
                  setStageId(null);
                }}
                className={cn(
                  "h-9 rounded-md border px-3 text-sm font-semibold transition-colors",
                  p.id === pipelineId
                    ? "border-primary bg-primary/10 text-primary"
                    : "hover:bg-muted",
                )}
              >
                {p.name}
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend className="mb-2 text-sm font-semibold">Stage</legend>
          {target.isLoading ? (
            <p className="text-sm text-muted-foreground">Loading stages…</p>
          ) : (
            <div className="overflow-hidden rounded-[10px] border">
              {live.map((s) => (
                <label
                  key={s.id}
                  className="flex h-11 cursor-pointer items-center gap-3 border-b px-3.5 text-sm last:border-b-0 hover:bg-muted"
                >
                  <input
                    type="radio"
                    name="move-stage"
                    checked={picked?.id === s.id}
                    onChange={() => setStageId(s.id)}
                    className="size-4 accent-[var(--primary)]"
                  />
                  <span
                    aria-hidden
                    className={cn("size-2 rounded-full", colors.get(s.id))}
                  />
                  {s.name}
                </label>
              ))}
            </div>
          )}
        </fieldset>
      </div>

      <DialogFooter>
        <Button variant="clean" onClick={onClose}>
          Cancel
        </Button>
        <Button
          disabled={!picked}
          onClick={() => {
            if (!picked) return;
            onClose();
            onPick(picked);
          }}
        >
          Move
        </Button>
      </DialogFooter>
    </>
  );
}
