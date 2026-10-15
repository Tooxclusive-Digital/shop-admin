"use client";

import { useState } from "react";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  MoreHorizontal,
  Pencil,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { useFormatMoney } from "@/shared/utils/format-money";
import { stageColors } from "../config/stage-colors";
import { useStageMutations } from "../hooks/use-pipeline";
import type { DealCard, Stage, StageType } from "../types/pipeline.type";

const LIVE: StageType[] = ["open", "on_hold"];
const FOLLOW_UP_CHOICES = [1, 2, 3, 5, 7, 14];

type Mutations = ReturnType<typeof useStageMutations>;

/** Where a removed stage's deals can go, matching the server's rule. */
export function rehomeTargets(stage: Stage, stages: Stage[]) {
  return stages.filter(
    (s) =>
      s.id !== stage.id &&
      (s.type === stage.type ||
        (LIVE.includes(stage.type) && s.type === "open")),
  );
}

/** Why a stage can't go at all, if it can't: the last of a kind. */
export function cantRemoveReason(stage: Stage, stages: Stage[]) {
  if (stage.type === "on_hold") return null;
  const others = stages.filter(
    (s) => s.id !== stage.id && s.type === stage.type,
  );
  if (others.length) return null;
  return `The pipeline needs at least one ${stage.type === "open" ? "open" : stage.type} stage`;
}

/**
 * A board column's "⋯": rename it, set when its deals are followed up,
 * add a stage either side, remove it. For people who manage the pipeline.
 */
export function StageMenu({
  stage,
  stages,
  mutations,
  dealsPreview,
  onRename,
}: {
  stage: Stage;
  stages: Stage[];
  mutations: Mutations;
  /** The column's loaded cards, to name what moves. */
  dealsPreview?: DealCard[];
  onRename: () => void;
}) {
  const [adding, setAdding] = useState<"before" | "after" | null>(null);
  const [removing, setRemoving] = useState(false);
  const live = LIVE.includes(stage.type);
  const blocked = cantRemoveReason(stage, stages);

  const removeEmpty = () =>
    mutations.archiveStage.mutate(
      { stageId: stage.id },
      {
        onSuccess: () =>
          toast.success(`${stage.name} removed.`, {
            action: {
              label: "Undo",
              onClick: () => mutations.restoreStage.mutate(stage.id),
            },
          }),
      },
    );

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            aria-label={`Stage options for ${stage.name}`}
            className="inline-flex size-[26px] items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-background hover:text-foreground data-[state=open]:bg-background data-[state=open]:text-foreground"
          >
            <MoreHorizontal className="size-4" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-60">
          <DropdownMenuItem onSelect={onRename}>
            <Pencil />
            Rename
          </DropdownMenuItem>
          {stage.type === "open" && (
            <DropdownMenuSub>
              <DropdownMenuSubTrigger>
                <CalendarDays />
                Follow up after
                <span className="ml-auto pl-3 text-xs text-muted-foreground">
                  {stage.followUpDays === null
                    ? "Ask"
                    : `${stage.followUpDays} ${stage.followUpDays === 1 ? "day" : "days"}`}
                </span>
              </DropdownMenuSubTrigger>
              <DropdownMenuSubContent className="w-48">
                <DropdownMenuRadioGroup
                  value={String(stage.followUpDays ?? "ask")}
                  onValueChange={(v) =>
                    mutations.updateStage.mutate({
                      stageId: stage.id,
                      patch: { followUpDays: v === "ask" ? null : Number(v) },
                    })
                  }
                >
                  {FOLLOW_UP_CHOICES.map((d) => (
                    <DropdownMenuRadioItem key={d} value={String(d)}>
                      {d} {d === 1 ? "day" : "days"}
                    </DropdownMenuRadioItem>
                  ))}
                  <DropdownMenuSeparator />
                  <DropdownMenuRadioItem value="ask">
                    Ask for a date each time
                  </DropdownMenuRadioItem>
                </DropdownMenuRadioGroup>
              </DropdownMenuSubContent>
            </DropdownMenuSub>
          )}
          {live && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={() => setAdding("before")}>
                <ChevronLeft />
                Add a stage before
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => setAdding("after")}>
                <ChevronRight />
                Add a stage after
              </DropdownMenuItem>
            </>
          )}
          <DropdownMenuSeparator />
          <DropdownMenuItem
            disabled={!!blocked}
            title={blocked ?? undefined}
            variant="destructive"
            onSelect={() =>
              stage.dealCount > 0 ? setRemoving(true) : removeEmpty()
            }
          >
            <Trash2 />
            {stage.dealCount > 0 ? "Remove stage…" : "Remove stage"}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <AddStageDialog
        anchor={adding ? { stage, where: adding } : null}
        mutations={mutations}
        onClose={() => setAdding(null)}
      />
      <RemoveStageDialog
        stage={removing ? stage : null}
        stages={stages}
        mutations={mutations}
        dealsPreview={dealsPreview}
        onClose={() => setRemoving(false)}
      />
    </>
  );
}

/** A new open stage right before or after another, named on the spot. */
export function AddStageDialog({
  anchor,
  mutations,
  onClose,
}: {
  anchor: { stage: Stage; where: "before" | "after" } | null;
  mutations: Mutations;
  onClose: () => void;
}) {
  return (
    <Dialog open={!!anchor} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-[440px] bg-background">
        {anchor && (
          <AddStageForm
            anchor={anchor}
            mutations={mutations}
            onClose={onClose}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function AddStageForm({
  anchor,
  mutations,
  onClose,
}: {
  anchor: { stage: Stage; where: "before" | "after" };
  mutations: Mutations;
  onClose: () => void;
}) {
  const [name, setName] = useState("");
  const [days, setDays] = useState("2");

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    mutations.createStage.mutate(
      {
        name: name.trim(),
        type: "open",
        followUpDays: days ? Math.min(365, Number(days)) : null,
        ...(anchor.where === "after"
          ? { afterStageId: anchor.stage.id }
          : { beforeStageId: anchor.stage.id }),
      },
      { onSuccess: onClose },
    );
  };

  return (
    <form onSubmit={submit}>
      <DialogHeader>
        <DialogTitle>
          Add a stage {anchor.where} {anchor.stage.name}
        </DialogTitle>
        <DialogDescription>
          An open stage on this pipeline. You can rename or remove it later.
        </DialogDescription>
      </DialogHeader>
      <div className="flex flex-col gap-4 py-4">
        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-medium">Name</span>
          <input
            autoFocus
            value={name}
            maxLength={60}
            placeholder="e.g. Site visit"
            onChange={(e) => setName(e.target.value)}
            className="h-10 rounded-md border bg-background px-3 text-sm outline-none focus:border-primary"
          />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-medium">Follow up after</span>
          <span className="flex h-10 w-[150px] items-center gap-1.5 rounded-md border bg-background px-3 focus-within:border-primary">
            <input
              inputMode="numeric"
              aria-label="Days"
              value={days}
              placeholder="—"
              onChange={(e) =>
                setDays(e.target.value.replace(/\D/g, "").slice(0, 3))
              }
              className="w-full min-w-0 bg-transparent text-sm tabular-nums outline-none"
            />
            <span className="text-sm text-muted-foreground">days</span>
          </span>
          <span className="text-[13px] text-muted-foreground">
            Left empty, a deal moved in asks for its date.
          </span>
        </label>
      </div>
      <DialogFooter>
        <Button type="button" variant="clean" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" isLoading={mutations.createStage.isPending}>
          Add stage
        </Button>
      </DialogFooter>
    </form>
  );
}

/**
 * Removing a stage that still has deals: they go somewhere first. Their
 * follow-ups stay as they are, and the stage can be restored later.
 */
export function RemoveStageDialog({
  stage,
  stages,
  mutations,
  dealsPreview,
  onClose,
}: {
  stage: Stage | null;
  stages: Stage[];
  mutations: Mutations;
  dealsPreview?: DealCard[];
  onClose: () => void;
}) {
  return (
    <Dialog open={!!stage} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-[520px] bg-background">
        {stage && (
          <RemoveStageForm
            key={stage.id}
            stage={stage}
            stages={stages}
            mutations={mutations}
            dealsPreview={dealsPreview}
            onClose={onClose}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function RemoveStageForm({
  stage,
  stages,
  mutations,
  dealsPreview,
  onClose,
}: {
  stage: Stage;
  stages: Stage[];
  mutations: Mutations;
  dealsPreview?: DealCard[];
  onClose: () => void;
}) {
  const { wholeFromMinor } = useFormatMoney();
  const colors = stageColors(stages);
  const targets = rehomeTargets(stage, stages);
  // The next stage along by default, else the one before.
  const fallback =
    targets.find((s) => s.position > stage.position) ??
    targets[targets.length - 1];
  const [to, setTo] = useState<string | undefined>(fallback?.id);
  const target = targets.find((s) => s.id === to);
  const n = stage.dealCount;
  const shown = (dealsPreview ?? []).slice(0, 5);

  const submit = () => {
    if (!target) return;
    mutations.archiveStage.mutate(
      { stageId: stage.id, moveDealsTo: target.id },
      {
        onSuccess: () => {
          onClose();
          toast.success(
            `${stage.name} removed. Its ${n} ${n === 1 ? "deal is" : "deals are"} in ${target.name}.`,
          );
        },
      },
    );
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle>Remove {stage.name}?</DialogTitle>
        <DialogDescription>
          It has {n} {n === 1 ? "deal" : "deals"}. Pick a stage for{" "}
          {n === 1 ? "it" : "them"} and {n === 1 ? "it moves" : "they move"}{" "}
          there first.
        </DialogDescription>
      </DialogHeader>

      <div className="flex flex-col gap-2 py-2">
        <span className="text-sm font-semibold">
          Move {n === 1 ? "it" : "its deals"} to
        </span>
        {targets.length ? (
          <Select value={to} onValueChange={setTo}>
            <SelectTrigger className="h-10 w-full">
              <SelectValue placeholder="Pick a stage" />
            </SelectTrigger>
            <SelectContent>
              {targets.map((s) => (
                <SelectItem key={s.id} value={s.id}>
                  <span className="inline-flex items-center gap-2">
                    <span
                      aria-hidden
                      className={cn("size-2 rounded-full", colors.get(s.id))}
                    />
                    {s.name}
                  </span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        ) : (
          <p className="text-sm text-muted-foreground">
            There&apos;s no other stage of this kind for them to go to. Add one
            first.
          </p>
        )}
      </div>

      {shown.length > 0 && (
        <ul className="mt-1 divide-y rounded-[10px] border">
          {shown.map((d) => (
            <li key={d.id} className="flex items-center gap-3 px-3.5 py-2.5">
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13.5px] font-semibold">
                  {d.customer.name}
                </span>
                <span className="block truncate text-[12.5px] text-muted-foreground">
                  {d.title}
                </span>
              </span>
              <span className="text-[13.5px] font-semibold tabular-nums">
                {wholeFromMinor(d.valueMinor, d.currency)}
              </span>
            </li>
          ))}
          {n > shown.length && (
            <li className="px-3.5 py-2 text-[13px] text-muted-foreground">
              and {n - shown.length} more
            </li>
          )}
        </ul>
      )}

      <p className="mt-3 text-[13px] leading-relaxed text-muted-foreground">
        Their next follow-ups stay as they are. {stage.name} comes off the
        board; their timelines keep its name, and you can bring it back from
        Settings → Pipelines.
      </p>

      <DialogFooter className="mt-2">
        <Button variant="clean" onClick={onClose}>
          Cancel
        </Button>
        <Button
          variant="destructive"
          disabled={!target}
          onClick={submit}
          isLoading={mutations.archiveStage.isPending}
        >
          Move {n} {n === 1 ? "deal" : "deals"} and remove
        </Button>
      </DialogFooter>
    </>
  );
}
