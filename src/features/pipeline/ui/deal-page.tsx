"use client";

import { useEffect, useRef, useState } from "react";
import {
  Archive,
  Check,
  Kanban,
  MoreHorizontal,
  Shuffle,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { BackButton } from "@/shared/ui/back-button";
import { Button } from "@/shared/ui/button";
import Loading from "@/shared/ui/loading";
import PageHeader from "@/shared/ui/page-header";
import { EmptyState } from "@/shared/ui/empty-state";
import { FilterChips } from "@/shared/ui/filter-chips";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import { useFormatMoney } from "@/shared/utils/format-money";
import {
  useArchiveDeal,
  useCreateActivity,
  useDeal,
  useDealActivities,
  usePipeline,
  useMoveDeal,
  useRestoreDeal,
  useUndoMove,
} from "../hooks/use-pipeline";
import { lostLabel, onHoldLabel } from "../config/pipeline-labels";
import type {
  DealDetail,
  LoggableType,
  Stage,
  TimelineTab,
} from "../types/pipeline.type";
import {
  daysSince,
  formatDay,
  lagosDayOf,
  lagosToday,
} from "../utils/follow-up-dates";
import { CustomerPanel } from "./customer-panel";
import {
  ALL_LOGS,
  DealComposer,
  type DealComposerHandle,
} from "./deal-composer";
import { DealDetails } from "./deal-details";
import { DealPeople } from "./deal-people";
import { DealSalesPanel } from "./deal-sales-panel";
import { DealProductsPanel } from "./deal-products-panel";
import { DealTimeline } from "./deal-timeline";
import { MoveDialog, type MoveDetails, type MoveTarget } from "./move-dialog";
import { MovePipelineDialog } from "./move-pipeline-dialog";
import { NextFollowUp } from "./next-follow-up";
import { UNDO_TOAST_MS } from "./deal-actions";
import { StageBar } from "./stage-bar";

export function DealPage({ dealId }: { dealId: string }) {
  const q = useDeal(dealId);

  if (q.isLoading) return <Loading />;
  if (!q.data) {
    return (
      <>
        <BackButton href="/sales/pipeline" label="Pipeline" />
        <EmptyState
          icon={<Kanban />}
          title="This deal isn't here"
          description="It may belong to a store you don't work in, or to someone else's pipeline."
          primaryAction={{
            label: "Back to the pipeline",
            href: "/sales/pipeline",
          }}
        />
      </>
    );
  }
  return <DealView detail={q.data} />;
}

type Pending = { target: MoveTarget; needsDate: boolean };

/** What each timeline tab's composer writes; none on Stage history. */
const COMPOSER: Record<TimelineTab, LoggableType[] | null> = {
  timeline: ALL_LOGS,
  notes: ["note"],
  activities: ["call", "whatsapp", "visit", "email", "instagram"],
  follow_ups: ["follow_up"],
  stages: null,
  // A file goes on with a note.
  files: ["note"],
};

function DealView({ detail }: { detail: DealDetail }) {
  const { wholeFromMinor } = useFormatMoney();
  const { deal, stage } = detail;
  const moveDeal = useMoveDeal();
  const undoMove = useUndoMove();
  const archiveDeal = useArchiveDeal();
  const restoreDeal = useRestoreDeal();
  const logNote = useCreateActivity(deal.id);
  const composer = useRef<DealComposerHandle>(null);
  const [pending, setPending] = useState<Pending | null>(null);
  const [reached, setReached] = useState<"whatsapp" | "call" | null>(null);
  const [askLog, setAskLog] = useState<"whatsapp" | "call" | null>(null);
  const [crossing, setCrossing] = useState(false);
  const [tab, setTab] = useState<TimelineTab>("timeline");
  // Each tab's first page brings every tab's count; switching keeps the
  // last ones while the new tab loads.
  const timeline = useDealActivities(deal.id, tab);
  const fresh = timeline.data?.pages[0]?.counts;
  const [counts, setCounts] = useState(fresh);
  if (fresh && fresh !== counts) setCounts(fresh);
  // The store's pipelines, for "Move to another pipeline…".
  const store = usePipeline(deal.storeId, deal.pipelineId);
  const pipelines = store.data?.pipelines ?? [];
  const pipelineName = pipelines.find((p) => p.id === deal.pipelineId)?.name;

  const today = lagosToday();
  const archived = !!deal.archivedAt;
  const canChange = detail.can.update && !archived;
  const won = detail.stages.find((s) => s.type === "won");
  const lost = detail.stages.find((s) => s.type === "lost");
  const isClosed = stage?.type === "won" || stage?.type === "lost";

  // Back from WhatsApp: offer to log the chat while it's fresh. A call
  // doesn't leave the tab, so it asks straight away.
  useEffect(() => {
    if (reached !== "whatsapp") return;
    const onFocus = () => {
      setAskLog("whatsapp");
      setReached(null);
    };
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [reached]);

  const move = (target: MoveTarget, details: MoveDetails = {}) => {
    const { note, ...payload } = details;
    moveDeal.mutate(
      {
        dealId: deal.id,
        stageId: target.id,
        version: deal.version,
        ...payload,
      },
      {
        onSuccess: (res) => {
          setPending(null);
          // On hold's optional note goes on the timeline after the move.
          if (note) logNote.mutate({ type: "note", body: note });
          toast.success(
            target.type === "won"
              ? "Marked as won."
              : target.type === "lost"
                ? "Marked as lost."
                : `Moved to ${target.pipelineId && target.pipelineId !== deal.pipelineId ? `${pipelines.find((p) => p.id === target.pipelineId)?.name ?? "another pipeline"}: ` : ""}${target.name}.`,
            {
              duration: UNDO_TOAST_MS,
              action: res.moveId
                ? {
                    label: "Undo",
                    onClick: () =>
                      undoMove.mutate({ dealId: deal.id, moveId: res.moveId! }),
                  }
                : undefined,
            },
          );
        },
      },
    );
  };

  const pick = (s: Stage) => {
    const target = {
      id: s.id,
      name: s.name,
      type: s.type,
      pipelineId: s.pipelineId,
    };
    if (s.type === "on_hold" || s.type === "lost") {
      return setPending({ target, needsDate: false });
    }
    const hasDefault = s.followUpDays !== null || s.followUpOnNeededBy;
    if (s.type === "open" && !hasDefault) {
      return setPending({ target, needsDate: true });
    }
    move(target);
  };

  const inStage = daysSince(deal.stageEnteredAt, today);
  const status = (() => {
    if (!stage) return null;
    if (stage.type === "won" && deal.wonAt) {
      return `Won on ${formatDay(lagosDayOf(deal.wonAt), today)}.`;
    }
    if (stage.type === "lost" && deal.lostAt) {
      const reason = lostLabel(deal.lostReason);
      return `Lost on ${formatDay(lagosDayOf(deal.lostAt), today)}${reason ? `: ${reason.toLowerCase()}` : ""}.${deal.lostNote ? ` ${deal.lostNote}` : ""}`;
    }
    const since = formatDay(lagosDayOf(deal.stageEnteredAt), today);
    const hold =
      stage.type === "on_hold" ? onHoldLabel(deal.onHoldReason) : null;
    const how =
      inStage === 0
        ? `In ${stage.name} since today.`
        : `In ${stage.name} for ${inStage} ${inStage === 1 ? "day" : "days"}, since ${since}.`;
    return `${how}${hold ? ` ${hold}.` : ""}`;
  })();

  const description = [
    detail.customer?.displayName,
    wholeFromMinor(deal.valueMinor, deal.currency),
    deal.owner?.name ?? "Nobody yet",
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <section>
      <BackButton
        href={`/sales/pipeline?pipeline=${deal.pipelineId}`}
        label={pipelineName ?? "Pipeline"}
      />
      <PageHeader title={deal.title} description={description}>
        {canChange && !isClosed && lost && (
          <Button variant="outline" onClick={() => pick(lost)}>
            <XCircle />
            Mark lost
          </Button>
        )}
        {canChange && !isClosed && won && (
          <Button onClick={() => pick(won)} isLoading={moveDeal.isPending}>
            <Check />
            Mark won
          </Button>
        )}
        {detail.can.update && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="icon" aria-label="More actions">
                <MoreHorizontal />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {archived ? (
                <DropdownMenuItem
                  onSelect={() =>
                    restoreDeal.mutate({
                      dealId: deal.id,
                      nextFollowUpOn: null,
                    })
                  }
                >
                  Restore to the board
                </DropdownMenuItem>
              ) : (
                <>
                  {pipelines.length > 1 && (
                    <DropdownMenuItem onSelect={() => setCrossing(true)}>
                      <Shuffle />
                      Move to another pipeline…
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuItem
                    onSelect={() =>
                      archiveDeal.mutate({
                        dealId: deal.id,
                        version: deal.version,
                      })
                    }
                  >
                    <Archive />
                    Archive
                  </DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </PageHeader>

      {archived && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-[10px] border bg-muted px-4 py-3 text-sm">
          <span>
            Archived on {formatDay(lagosDayOf(deal.archivedAt!), today)}.
            It&apos;s off the board and nobody is reminded about it.
          </span>
          {detail.can.update && (
            <Button
              variant="outline"
              onClick={() =>
                restoreDeal.mutate({ dealId: deal.id, nextFollowUpOn: null })
              }
              isLoading={restoreDeal.isPending}
            >
              Restore
            </Button>
          )}
        </div>
      )}

      <StageBar
        stages={detail.stages}
        currentStageId={deal.stageId}
        disabled={!canChange}
        onPick={pick}
      />
      {status && (
        <p className="mt-2 text-[13px] text-muted-foreground">{status}</p>
      )}

      {/* Eight to four: the conversation gets the room; one column below
          lg. */}
      <div className="mt-7 grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,8fr)_minmax(0,4fr)] lg:gap-0">
        <section aria-label="Timeline" className="min-w-0 lg:pr-6">
          {askLog && canChange && (
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-primary bg-primary/10 px-4 py-3 text-sm">
              <span className="font-medium text-primary">
                {askLog === "whatsapp"
                  ? "Back from WhatsApp. Log the chat while it's fresh?"
                  : "Log the call when you're done?"}
              </span>
              <div className="flex gap-2">
                <Button
                  onClick={() => {
                    // Back to a tab whose composer logs it.
                    if (!COMPOSER[tab]?.includes(askLog)) setTab("timeline");
                    // After the tab's composer has rendered.
                    requestAnimationFrame(() =>
                      composer.current?.startLog(askLog),
                    );
                    setAskLog(null);
                  }}
                >
                  Log it
                </Button>
                <Button variant="clean" onClick={() => setAskLog(null)}>
                  Not now
                </Button>
              </div>
            </div>
          )}

          {detail.nextFollowUp ? (
            <NextFollowUp
              key={detail.nextFollowUp.id}
              dealId={deal.id}
              followUp={detail.nextFollowUp}
              needsNext={!isClosed}
              disabled={!canChange}
              afterSale={
                stage?.type === "won" && detail.customer
                  ? {
                      id: detail.customer.id,
                      name: detail.customer.displayName,
                    }
                  : null
              }
            />
          ) : (
            !isClosed &&
            !archived && (
              <div className="rounded-[10px] border border-dashed px-4 py-3.5 text-sm text-muted-foreground">
                No follow-up set. Add one with the Follow-up tab below.
              </div>
            )
          )}

          <div className="mt-5">
            <DealSalesPanel detail={detail} />
          </div>

          <FilterChips<TimelineTab>
            className="mt-6"
            value={tab}
            onChange={setTab}
            scrollable
            chips={[
              { value: "timeline", label: "Timeline" },
              {
                value: "notes",
                label: "Notes",
                count: counts?.notes || undefined,
              },
              {
                value: "activities",
                label: "Activities",
                count: counts?.activities || undefined,
              },
              {
                value: "follow_ups",
                label: "Follow-ups",
                count: counts?.followUps || undefined,
              },
              {
                value: "stages",
                label: "Stage history",
                count: counts?.stages || undefined,
              },
              {
                value: "files",
                label: "Files",
                count: counts?.files || undefined,
              },
            ]}
          />
          {COMPOSER[tab] && (
            <div className="mt-4">
              <DealComposer
                ref={composer}
                dealId={deal.id}
                disabled={!canChange}
                types={COMPOSER[tab]}
                people={{
                  storeId: deal.storeId,
                  owner: deal.owner,
                  collaborators: detail.collaborators,
                  canAddPeople: detail.can.managePeople,
                }}
              />
            </div>
          )}
          <DealTimeline
            dealId={deal.id}
            tab={tab}
            hideFollowUpId={detail.nextFollowUp?.id ?? null}
          />
        </section>

        {/* The products sit beside the conversation, folded once there
            are many, so a quote with twenty lines doesn't push the
            timeline down the page. */}
        {/* A line down between the columns, the full height of the page. */}
        <aside className="flex min-w-0 flex-col gap-7 lg:self-stretch lg:border-l lg:pl-6">
          <DealDetails detail={detail} />
          <DealProductsPanel detail={detail} />
          <DealPeople detail={detail} />
          <CustomerPanel
            detail={detail}
            onReachOut={(how) =>
              how === "call" ? setAskLog("call") : setReached("whatsapp")
            }
          />
        </aside>
      </div>

      <MovePipelineDialog
        deal={
          crossing
            ? {
                customerName: detail.customer?.displayName ?? deal.title,
                pipelineId: deal.pipelineId,
              }
            : null
        }
        storeId={deal.storeId}
        pipelines={pipelines}
        onPick={pick}
        onClose={() => setCrossing(false)}
      />
      <MoveDialog
        open={!!pending}
        target={pending?.target ?? null}
        needsDate={pending?.needsDate}
        deal={{
          customerName: detail.customer?.displayName ?? "",
          title: deal.title,
          valueMinor: deal.valueMinor,
          currency: deal.currency,
        }}
        isSubmitting={moveDeal.isPending}
        onCancel={() => setPending(null)}
        onConfirm={(details) => pending && move(pending.target, details)}
      />
    </section>
  );
}
