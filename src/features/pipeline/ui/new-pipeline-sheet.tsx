"use client";

import { useState, type FormEvent } from "react";
import { cn } from "@/lib/utils";
import { FormSheet } from "@/shared/ui/form-sheet";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import { colorsInOrder } from "../config/stage-colors";
import { usePipelineMutations } from "../hooks/use-pipeline";
import type { PipelineSummary, PipelineTemplate } from "../types/pipeline.type";
import { useDone } from "@/shared/hooks/use-done";

type From = { kind: "template"; key: string } | { kind: "copy"; id: string };

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  storeId: string | null;
  storeName: string;
  templates: PipelineTemplate[];
  pipelines: PipelineSummary[];
  /** Picked to begin with: the template the pipeline on screen used. */
  defaultTemplateKey?: string;
  onCreated: (pipelineId: string) => void;
};

const stages = (n: number) => `${n} ${n === 1 ? "stage" : "stages"}`;

/**
 * Another pipeline for the store, without leaving the board: a name, and
 * the stages to start with. Templates are one line each, a strip of their
 * stage colours to tell them apart; the one picked opens to show its
 * stages, so the list stays short enough to scan.
 */
export function NewPipelineSheet({
  open,
  onOpenChange,
  storeId,
  storeName,
  templates,
  pipelines,
  defaultTemplateKey,
  onCreated,
}: Props) {
  const m = usePipelineMutations(storeId);
  const saved = useDone();
  const [name, setName] = useState("");
  const [nameError, setNameError] = useState<string | null>(null);
  const [from, setFrom] = useState<From | null>(null);
  const picked: From | null =
    from ??
    ((defaultTemplateKey ?? templates[0]?.key)
      ? { kind: "template", key: defaultTemplateKey ?? templates[0].key }
      : null);

  const close = () => {
    saved.clear();
    onOpenChange(false);
    setName("");
    setNameError(null);
    setFrom(null);
  };

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setNameError("Give the pipeline a name");
      return;
    }
    if (!picked) return;
    m.createPipeline.mutate(
      {
        name: trimmed,
        ...(picked.kind === "template"
          ? { templateKey: picked.key }
          : { copyFromPipelineId: picked.id }),
      },
      {
        onSuccess: (data) => {
          saved.show(() => {
            close();
            if (data.pipelineId) onCreated(data.pipelineId);
          });
        },
      },
    );
  };

  return (
    <FormSheet
      open={open}
      title="New pipeline"
      description={`For ${storeName}: a board of its own, with its own stages and deals.`}
      onClose={close}
      onSubmit={submit}
      isSubmitting={m.createPipeline.isPending}
      busyLabel="Creating"
      doneLabel="Created"
      isDone={saved.isDone}
      submitLabel="Create pipeline"
    >
      <div className="flex flex-col gap-[22px] pb-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="new-pipeline-name">Name</Label>
          <Input
            id="new-pipeline-name"
            autoFocus
            value={name}
            maxLength={60}
            placeholder="e.g. Hotels and corporate"
            aria-invalid={!!nameError}
            onChange={(e) => {
              setName(e.target.value);
              if (nameError) setNameError(null);
            }}
          />
          {nameError && (
            <p className="text-[14px] text-destructive">{nameError}</p>
          )}
        </div>

        <div
          role="radiogroup"
          aria-label="Start from"
          className="flex flex-col gap-[22px]"
        >
          <div className="flex flex-col gap-2">
            <div>
              <div className="text-sm font-medium">Start from a template</div>
              <p className="text-[14px] text-muted-foreground">
                Rename, add or remove stages afterwards, right on the board.
              </p>
            </div>
            <div className="overflow-hidden rounded-[10px] border">
              {templates.map((t) => (
                <TemplateRow
                  key={t.key}
                  template={t}
                  picked={picked?.kind === "template" && picked.key === t.key}
                  onPick={() => setFrom({ kind: "template", key: t.key })}
                />
              ))}
            </div>
          </div>

          {pipelines.length > 0 && (
            <div className="flex flex-col gap-2">
              <div>
                <div className="text-sm font-medium">Or copy one of yours</div>
                <p className="text-[14px] text-muted-foreground">
                  Its stages and follow-up days, without its deals.
                </p>
              </div>
              <div className="overflow-hidden rounded-[10px] border">
                {pipelines.map((p) => {
                  const on = picked?.kind === "copy" && picked.id === p.id;
                  return (
                    <Choice
                      key={p.id}
                      picked={on}
                      onPick={() => setFrom({ kind: "copy", id: p.id })}
                      title={p.name}
                      aside={stages(p.stageCount)}
                    />
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </FormSheet>
  );
}

function TemplateRow({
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
    <Choice
      picked={picked}
      onPick={onPick}
      title={template.name}
      aside={stages(template.stages.length)}
    >
      {/* The stages as a strip of their colours: enough to tell a long
          sales cycle from a short one at a glance. */}
      <span aria-hidden className="mt-2 flex h-1.5 max-w-[200px] gap-[3px]">
        {colors.map((c, i) => (
          <span key={i} className={cn("flex-1 rounded-full", c)} />
        ))}
      </span>
      {picked && (
        <span className="mt-3 flex flex-wrap gap-1.5">
          {template.stages.map((s, i) => (
            <span
              key={s.name}
              className="inline-flex h-[26px] items-center gap-1.5 rounded-md border bg-background px-2 text-[13.5px]"
            >
              <span
                aria-hidden
                className={cn("size-[7px] rounded-full", colors[i])}
              />
              {s.name}
            </span>
          ))}
        </span>
      )}
    </Choice>
  );
}

/** One row of the list, as a radio. */
function Choice({
  picked,
  onPick,
  title,
  aside,
  children,
}: {
  picked: boolean;
  onPick: () => void;
  title: string;
  aside: string;
  children?: React.ReactNode;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={picked}
      onClick={onPick}
      className={cn(
        "flex w-full items-start gap-3 border-b px-3.5 py-3 text-left transition-colors last:border-b-0",
        picked ? "bg-primary/5" : "hover:bg-muted/60",
      )}
    >
      <span
        aria-hidden
        className={cn(
          "mt-0.5 inline-flex size-[18px] shrink-0 items-center justify-center rounded-full",
          picked ? "bg-primary" : "border-[1.5px] border-input bg-background",
        )}
      >
        {picked && <span className="size-2 rounded-full bg-white" />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline justify-between gap-3">
          <span className="text-[14.5px] font-semibold">{title}</span>
          <span className="shrink-0 text-[13.5px] text-muted-foreground">
            {aside}
          </span>
        </span>
        {children}
      </span>
    </button>
  );
}
