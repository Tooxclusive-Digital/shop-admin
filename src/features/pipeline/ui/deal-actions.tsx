"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Archive,
  ArrowRight,
  CheckCircle2,
  Clock,
  ExternalLink,
  MoreHorizontal,
  RotateCcw,
  Shuffle,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { createActivityApi } from "../api/pipeline.api";
import {
  useArchiveDeal,
  useMoveDeal,
  useRestoreDeal,
  useSnoozeDeal,
  useUndoMove,
} from "../hooks/use-pipeline";
import type {
  DealCard as Deal,
  PipelineSummary,
  Stage,
} from "../types/pipeline.type";
import {
  addDays,
  formatDay,
  lagosDayOf,
  lagosToday,
  snoozeChoices,
} from "../utils/follow-up-dates";
import { MoveDialog, type MoveDetails, type MoveTarget } from "./move-dialog";
import { MovePipelineDialog } from "./move-pipeline-dialog";
import { PickDateDialog } from "./next-follow-up";

// Long enough to notice a mistake and reach for Undo.
export const UNDO_TOAST_MS = 10_000;

type Pending = { deal: Deal; target: MoveTarget; needsDate: boolean };

/** What the server will pick when no date is given, to say so in the toast. */
export function defaultDay(stage: Stage, deal: Deal): string | null {
  const today = lagosToday();
  if (stage.followUpOnNeededBy && deal.neededBy && deal.neededBy >= today) {
    return deal.neededBy;
  }
  return addDays(today, stage.followUpDays ?? 3);
}

/**
 * A move needs asking about when it's on hold or lost (why), or into an
 * open stage with no default follow-up (when). Anything else moves at once.
 */
export function moveNeeds(stage: Stage): "nothing" | "date" | "details" {
  if (stage.type === "won") return "nothing";
  if (stage.type === "lost" || stage.type === "on_hold") return "details";
  return stage.followUpDays !== null || stage.followUpOnNeededBy
    ? "nothing"
    : "date";
}

/**
 * Moving, snoozing, archiving and restoring one deal, with the toast and
 * Undo each gives: the board's drag and drop, its cards' menus and the
 * list's rows all go through here. Render `dialogs` once.
 */
export function useDealActions(
  stages: Stage[],
  /** The store's pipelines, for "Move to another pipeline…". */
  where: { storeId: string | null; pipelines: PipelineSummary[] } = {
    storeId: null,
    pipelines: [],
  },
) {
  const axios = useAxiosAuth();
  const moveDeal = useMoveDeal();
  const undoMove = useUndoMove();
  const archiveDeal = useArchiveDeal();
  const restoreDeal = useRestoreDeal();
  const snoozeDeal = useSnoozeDeal();
  const [pending, setPending] = useState<Pending | null>(null);
  const [snoozing, setSnoozing] = useState<Deal | null>(null);
  const [crossing, setCrossing] = useState<Deal | null>(null);

  const move = (
    deal: Deal,
    target: MoveTarget,
    details: MoveDetails,
    shownDay?: string | null,
  ) => {
    const { note, ...payload } = details;
    moveDeal.mutate(
      {
        dealId: deal.id,
        stageId: target.id,
        version: deal.version,
        ...payload,
      },
      {
        onSuccess: async (res) => {
          setPending(null);
          if (note) {
            await createActivityApi(axios, deal.id, {
              type: "note",
              body: note,
            }).catch(() => toast.error("The move saved, but the note didn't"));
          }
          const day = details.nextFollowUpOn ?? shownDay;
          // Named with its pipeline when the deal changed pipeline.
          const elsewhere = where.pipelines.find(
            (p) =>
              p.id === target.pipelineId &&
              !stages.some((s) => s.id === target.id),
          );
          const place = elsewhere
            ? `${elsewhere.name}: ${target.name}`
            : target.name;
          const message =
            target.type === "won"
              ? `${deal.customer.name} marked as ${target.name.toLowerCase()}.`
              : target.type === "lost"
                ? `${deal.customer.name} marked as lost.`
                : `${deal.customer.name} moved to ${place}.${day ? ` Next follow-up ${formatDay(day)}.` : ""}`;
          toast.success(message, {
            duration: UNDO_TOAST_MS,
            action: res.moveId
              ? {
                  label: "Undo",
                  onClick: () =>
                    undoMove.mutate({ dealId: deal.id, moveId: res.moveId! }),
                }
              : undefined,
          });
        },
      },
    );
  };

  const requestMove = (deal: Deal, stageId: string) => {
    const stage = stages.find((s) => s.id === stageId);
    if (stage) moveToStage(deal, stage);
  };

  /** A move to any stage, this pipeline's or another's. */
  const moveToStage = (deal: Deal, stage: Stage) => {
    if (stage.id === deal.stageId) return;
    const target = {
      id: stage.id,
      name: stage.name,
      type: stage.type,
      pipelineId: stage.pipelineId,
    };
    const needs = moveNeeds(stage);
    if (needs === "nothing") {
      move(
        deal,
        target,
        {},
        stage.type === "won" ? null : defaultDay(stage, deal),
      );
    } else {
      setPending({ deal, target, needsDate: needs === "date" });
    }
  };

  const archive = (deal: Deal) =>
    archiveDeal.mutate(
      { dealId: deal.id, version: deal.version },
      {
        onSuccess: () =>
          toast.success(`${deal.customer.name} archived.`, {
            duration: UNDO_TOAST_MS,
            action: {
              label: "Undo",
              // Back with the follow-up it had, if that day hasn't gone;
              // otherwise the stage's default.
              onClick: () => {
                const day = deal.nextFollowUpAt
                  ? lagosDayOf(deal.nextFollowUpAt)
                  : null;
                restoreDeal.mutate({
                  dealId: deal.id,
                  nextFollowUpOn: day && day >= lagosToday() ? day : null,
                });
              },
            },
          }),
      },
    );

  const restore = (deal: Deal) =>
    restoreDeal.mutate(
      { dealId: deal.id, nextFollowUpOn: null },
      {
        onSuccess: () =>
          toast.success(`${deal.customer.name} is back on the board.`),
      },
    );

  const snooze = (deal: Deal, day: string) =>
    snoozeDeal.mutate(
      { dealId: deal.id, dueOn: day, version: deal.version },
      {
        onSuccess: () =>
          toast.success(
            `${deal.customer.name}: next follow-up ${formatDay(day)}.`,
          ),
      },
    );

  const dialogs = (
    <>
      <MoveDialog
        open={!!pending}
        target={pending?.target ?? null}
        needsDate={pending?.needsDate}
        deal={
          pending
            ? {
                customerName: pending.deal.customer.name,
                title: pending.deal.title,
                valueMinor: pending.deal.valueMinor,
                currency: pending.deal.currency,
              }
            : null
        }
        isSubmitting={moveDeal.isPending}
        onCancel={() => setPending(null)}
        onConfirm={(details) =>
          pending && move(pending.deal, pending.target, details)
        }
      />
      <MovePipelineDialog
        deal={
          crossing
            ? {
                customerName: crossing.customer.name,
                pipelineId: stages[0]?.pipelineId ?? "",
              }
            : null
        }
        storeId={where.storeId}
        pipelines={where.pipelines}
        onPick={(stage) => crossing && moveToStage(crossing, stage)}
        onClose={() => setCrossing(null)}
      />
      <PickDateDialog
        open={!!snoozing}
        title="Snooze until"
        onCancel={() => setSnoozing(null)}
        onPick={(day) => {
          if (snoozing) snooze(snoozing, day);
          setSnoozing(null);
        }}
      />
    </>
  );

  return {
    stages,
    canCrossPipelines: where.pipelines.length > 1,
    requestMove,
    moveToStage,
    pickPipeline: setCrossing,
    archive,
    restore,
    snooze,
    pickSnoozeDay: setSnoozing,
    dialogs,
  };
}

export type DealActions = ReturnType<typeof useDealActions>;

/**
 * The "⋯" on a card or a row: open it, move it, close it, put it off or
 * put it away, without dragging or leaving the page.
 */
export function DealMenu({
  deal,
  actions,
  archived,
  className,
}: {
  deal: Deal;
  actions: DealActions;
  /** An archived deal can only come back. */
  archived?: boolean;
  className?: string;
}) {
  const router = useRouter();
  const here = actions.stages.find((s) => s.id === deal.stageId);
  const live = here?.type === "open" || here?.type === "on_hold";
  // A won deal can still have a follow-up someone set, to put off.
  const canSnooze = live || !!deal.nextFollowUpAt;
  const moveTo = actions.stages.filter(
    (s) => (s.type === "open" || s.type === "on_hold") && s.id !== deal.stageId,
  );
  const won = actions.stages.find((s) => s.type === "won");
  const lost = actions.stages.find((s) => s.type === "lost");
  const today = lagosToday();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={`Actions for ${deal.customer.name}`}
          // The card is a drag handle and a link: a press here must start
          // neither, and its keys mustn't pick the card up.
          onPointerDown={(e) => e.stopPropagation()}
          onKeyDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            e.preventDefault();
          }}
          className={cn(
            "inline-flex size-7 items-center justify-center rounded-md text-muted-foreground transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring data-[state=open]:bg-muted data-[state=open]:text-foreground",
            className,
          )}
        >
          <MoreHorizontal className="size-4" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        className="w-52"
        onClick={(e) => e.stopPropagation()}
        onPointerDown={(e) => e.stopPropagation()}
      >
        <DropdownMenuItem
          onSelect={() => router.push(`/sales/pipeline/${deal.id}`)}
        >
          <ExternalLink />
          Open deal
        </DropdownMenuItem>

        {archived ? (
          <DropdownMenuItem onSelect={() => actions.restore(deal)}>
            <RotateCcw />
            Restore to the board
          </DropdownMenuItem>
        ) : (
          <>
            <DropdownMenuSeparator />
            {moveTo.length > 0 && (
              <DropdownMenuSub>
                <DropdownMenuSubTrigger>
                  <ArrowRight />
                  {live ? "Move to" : "Reopen in"}
                </DropdownMenuSubTrigger>
                <DropdownMenuSubContent className="w-48">
                  {moveTo.map((s) => (
                    <DropdownMenuItem
                      key={s.id}
                      onSelect={() => actions.requestMove(deal, s.id)}
                    >
                      {s.name}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuSubContent>
              </DropdownMenuSub>
            )}
            {actions.canCrossPipelines && (
              <DropdownMenuItem onSelect={() => actions.pickPipeline(deal)}>
                <Shuffle />
                Move to another pipeline…
              </DropdownMenuItem>
            )}
            {won && here?.type !== "won" && (
              <DropdownMenuItem
                onSelect={() => actions.requestMove(deal, won.id)}
              >
                <CheckCircle2 />
                Mark {won.name.toLowerCase()}
              </DropdownMenuItem>
            )}
            {lost && here?.type !== "lost" && (
              <DropdownMenuItem
                onSelect={() => actions.requestMove(deal, lost.id)}
              >
                <XCircle />
                Mark {lost.name.toLowerCase()}
              </DropdownMenuItem>
            )}
            {canSnooze && (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuSub>
                  <DropdownMenuSubTrigger>
                    <Clock />
                    Snooze
                  </DropdownMenuSubTrigger>
                  <DropdownMenuSubContent className="w-44">
                    {snoozeChoices(today).map((c) => (
                      <DropdownMenuItem
                        key={c.label}
                        onSelect={() => actions.snooze(deal, c.day)}
                      >
                        {c.label}
                      </DropdownMenuItem>
                    ))}
                    <DropdownMenuItem
                      onSelect={() => actions.pickSnoozeDay(deal)}
                    >
                      Pick a date…
                    </DropdownMenuItem>
                  </DropdownMenuSubContent>
                </DropdownMenuSub>
              </>
            )}
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => actions.archive(deal)}>
              <Archive />
              Archive
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
