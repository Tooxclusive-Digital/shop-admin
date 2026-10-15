"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical, Kanban, MoreHorizontal, Plus } from "lucide-react";
import { BackButton } from "@/shared/ui/back-button";
import { Button } from "@/shared/ui/button";
import Loading from "@/shared/ui/loading";
import PageHeader from "@/shared/ui/page-header";
import { EmptyState } from "@/shared/ui/empty-state";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/shared/ui/tooltip";
import { cn } from "@/lib/utils";
import { useAuthPermissions } from "@/lib/auth/use-permissions";
import { hasPermission } from "@/lib/auth/has-permission";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { useAccessibleStores } from "@/features/settings/stores/core/hooks/use-accessible-stores";
import {
  usePipeline,
  usePipelineMutations,
  useRemovedStages,
  useStageMutations,
} from "../hooks/use-pipeline";
import { STAGE_TYPE_LABELS, TRIGGER_LABELS } from "../config/pipeline-labels";

const NO_TRIGGER = "none";
import { stageColors } from "../config/stage-colors";
import type {
  Pipeline,
  PipelineSummary,
  Stage,
  StageType,
  StageTrigger,
} from "../types/pipeline.type";
import { formatDay, lagosDayOf } from "../utils/follow-up-dates";
import { RemoveStageDialog, cantRemoveReason } from "./stage-menu";
import { NewPipelineSheet } from "./new-pipeline-sheet";
import { WebsiteLeadsSettings } from "./website-leads-settings";

export function PipelineSettings() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { permissions } = useAuthPermissions();
  const canSettings = hasPermission(permissions, ["deals.settings"]);
  const { activeStoreId } = useStoreScope();
  const { data: stores = [] } = useAccessibleStores();
  const storeName =
    stores.find((s: { id: string }) => s.id === activeStoreId)?.name ??
    "this store";
  const pipeline = usePipeline(activeStoreId, searchParams.get("pipeline"));
  const pipelineId = pipeline.data?.isSetUp ? pipeline.data.pipelineId : null;
  const m = useStageMutations(activeStoreId, pipelineId);
  const pm = usePipelineMutations(activeStoreId);
  const [newPipeline, setNewPipeline] = useState(false);

  if (!activeStoreId || pipeline.isLoading) return <Loading />;

  if (!canSettings || !pipeline.data?.isSetUp) {
    return (
      <>
        <BackButton href="/sales/pipeline" label="Pipeline" />
        <PageHeader title="Pipelines" />
        <EmptyState
          icon={<Kanban />}
          title={
            canSettings
              ? "Set up the pipeline first"
              : "Only someone who manages the pipeline can change it"
          }
          description={
            canSettings
              ? "Open Pipeline and pick how this store sells. The stages show up here after that."
              : "Ask the owner or a manager to change the stages."
          }
          primaryAction={{ label: "Go to Pipeline", href: "/sales/pipeline" }}
        />
      </>
    );
  }

  const data = pipeline.data;
  const current = data.pipelines.find((p) => p.id === data.pipelineId);
  const select = (id: string) =>
    router.replace(`/sales/pipeline/settings?pipeline=${id}`, {
      scroll: false,
    });

  return (
    <section className="max-w-[1080px]">
      <BackButton
        href={`/sales/pipeline?pipeline=${data.pipelineId}`}
        label="Pipeline"
      />
      <PageHeader
        title="Pipelines"
        description={`For ${storeName}. Each pipeline has its own stages and deals, and changes save as you make them.`}
      >
        <Button onClick={() => setNewPipeline(true)}>
          <Plus />
          New pipeline
        </Button>
      </PageHeader>

      <NewPipelineSheet
        open={newPipeline}
        onOpenChange={setNewPipeline}
        storeId={activeStoreId}
        storeName={storeName}
        templates={data.templates}
        pipelines={data.pipelines}
        defaultTemplateKey={current?.templateKey}
        onCreated={select}
      />

      <PipelinesTable data={data} mutations={pm} onSelect={select} />

      <section aria-labelledby="s-stages" className="mt-8">
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-3">
          <h2 id="s-stages" className="text-lg font-semibold">
            Stages in {current?.name ?? "this pipeline"}
          </h2>
          <Button variant="outline" size="sm" asChild>
            <Link
              href={`/sales/pipeline/settings/template?pipeline=${data.pipelineId}`}
            >
              Change template
            </Link>
          </Button>
        </div>
        <StagesTable key={data.pipelineId} stages={data.stages} mutations={m} />
      </section>

      <RemovedStages
        pipelineId={data.pipelineId}
        pipelineName={current?.name ?? "this pipeline"}
        mutations={m}
      />

      {/* Left out against a backend from before website leads. */}
      {data.websiteLeads && (
        <WebsiteLeadsSettings
          storeId={activeStoreId}
          storeName={storeName}
          pipelines={data.pipelines}
          value={data.websiteLeads}
        />
      )}
    </section>
  );
}

type Mutations = ReturnType<typeof useStageMutations>;
type PipelineMutations = ReturnType<typeof usePipelineMutations>;
type ReadyPipeline = Extract<Pipeline, { isSetUp: true }>;

/** The store's pipelines: pick one to edit, rename, reorder, archive. */
function PipelinesTable({
  data,
  mutations: pm,
  onSelect,
}: {
  data: ReadyPipeline;
  mutations: PipelineMutations;
  onSelect: (id: string) => void;
}) {
  const [order, setOrder] = useState<string[] | null>(null);
  const ids = order ?? data.pipelines.map((p) => p.id);
  const byId = new Map(data.pipelines.map((p) => [p.id, p]));
  const rows = ids
    .map((id) => byId.get(id))
    .filter(Boolean) as PipelineSummary[];
  const templateName = (key: string) =>
    data.templates.find((t) => t.key === key)?.name ?? key;

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );
  const onDragEnd = (e: DragEndEvent) => {
    if (!e.over || e.active.id === e.over.id) return;
    const next = arrayMove(
      ids,
      ids.indexOf(String(e.active.id)),
      ids.indexOf(String(e.over.id)),
    );
    setOrder(next);
    pm.reorderPipelines.mutate(next, { onSettled: () => setOrder(null) });
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={onDragEnd}
    >
      <div className="overflow-x-auto rounded-[10px] border">
        <table className="w-full min-w-[720px] border-collapse text-sm">
          <thead>
            <tr className="text-left text-[13px] text-muted-foreground">
              <th className="w-7 py-2">
                <span className="sr-only">Reorder</span>
              </th>
              <th className="px-2.5 py-2.5 font-medium">Name</th>
              <th className="px-2.5 py-2.5 font-medium">Started from</th>
              <th className="px-2.5 py-2.5 text-right font-medium">Stages</th>
              <th className="px-2.5 py-2.5 text-right font-medium">
                Live deals
              </th>
              <th className="w-11">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <SortableContext items={ids} strategy={verticalListSortingStrategy}>
            <tbody>
              {rows.map((p) => (
                <PipelineRow
                  key={p.id}
                  pipeline={p}
                  template={templateName(p.templateKey)}
                  current={p.id === data.pipelineId}
                  only={rows.length === 1}
                  mutations={pm}
                  onSelect={() => onSelect(p.id)}
                />
              ))}
            </tbody>
          </SortableContext>
        </table>
      </div>
    </DndContext>
  );
}

function PipelineRow({
  pipeline: p,
  template,
  current,
  only,
  mutations: pm,
  onSelect,
}: {
  pipeline: PipelineSummary;
  template: string;
  current: boolean;
  only: boolean;
  mutations: PipelineMutations;
  onSelect: () => void;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: p.id });
  const [name, setName] = useState(p.name);
  const blocked = only
    ? "A store keeps at least one pipeline"
    : p.liveDealCount > 0
      ? `Move its ${p.liveDealCount} live ${p.liveDealCount === 1 ? "deal" : "deals"} to another pipeline first`
      : null;

  return (
    <tr
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      onClick={onSelect}
      aria-selected={current}
      className={cn(
        "cursor-pointer border-t bg-background",
        current && "bg-primary/[0.07]",
        isDragging && "relative z-10 shadow-lg",
      )}
    >
      <td className="py-2" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          aria-label={`Move ${p.name}`}
          className="inline-flex h-8 w-7 cursor-grab items-center justify-center text-muted-foreground active:cursor-grabbing"
          {...attributes}
          {...listeners}
        >
          <GripVertical className="size-4" />
        </button>
      </td>
      <td className="px-2.5 py-2" onClick={(e) => e.stopPropagation()}>
        <input
          aria-label="Pipeline name"
          value={name}
          maxLength={60}
          onFocus={onSelect}
          onChange={(e) => setName(e.target.value)}
          onBlur={() => {
            const next = name.trim();
            if (!next) return setName(p.name);
            if (next !== p.name) {
              pm.renamePipeline.mutate(
                { pipelineId: p.id, name: next },
                { onError: () => setName(p.name) },
              );
            }
          }}
          className="h-9 w-full min-w-40 rounded-md border bg-background px-2.5 font-semibold outline-none focus:border-primary"
        />
      </td>
      <td className="px-2.5 py-2 text-muted-foreground">{template}</td>
      <td className="px-2.5 py-2 text-right tabular-nums">{p.stageCount}</td>
      <td className="px-2.5 py-2 text-right tabular-nums">{p.liveDealCount}</td>
      <td className="py-2 pr-1.5" onClick={(e) => e.stopPropagation()}>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              aria-label={`More for ${p.name}`}
              className="inline-flex size-8 items-center justify-center rounded-md text-muted-foreground hover:bg-muted"
            >
              <MoreHorizontal className="size-4" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuItem asChild>
              <Link href={`/sales/pipeline?pipeline=${p.id}`}>
                Open its board
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem
              disabled={!!blocked}
              title={blocked ?? undefined}
              variant="destructive"
              onSelect={() =>
                pm.archivePipeline.mutate(p.id, {
                  onSuccess: () => toast.success(`${p.name} archived.`),
                })
              }
            >
              Archive pipeline
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </td>
    </tr>
  );
}

/** Stages taken out of this pipeline, each with Restore. */
function RemovedStages({
  pipelineId,
  pipelineName,
  mutations: m,
}: {
  pipelineId: string;
  pipelineName: string;
  mutations: Mutations;
}) {
  const removed = useRemovedStages(pipelineId);
  const rows = removed.data ?? [];
  if (!rows.length) return null;

  return (
    <section aria-labelledby="s-removed" className="mt-8">
      <h2 id="s-removed" className="text-lg font-semibold">
        Removed from {pipelineName}
      </h2>
      <p className="mb-2.5 text-sm text-muted-foreground">
        Restored stages go back where they were, empty.
      </p>
      <ul className="divide-y rounded-[10px] border">
        {rows.map((r) => (
          <li key={r.id} className="flex items-center gap-3 px-3.5 py-3">
            <span className="min-w-0 flex-1">
              <span className="block font-semibold">{r.name}</span>
              <span className="block text-[12.5px] text-muted-foreground">
                Removed on {formatDay(lagosDayOf(r.archivedAt))}
                {r.archivedBy ? ` by ${r.archivedBy}` : ""}
              </span>
            </span>
            <Button
              variant="outline"
              size="sm"
              isLoading={
                m.restoreStage.isPending && m.restoreStage.variables === r.id
              }
              onClick={() =>
                m.restoreStage.mutate(r.id, {
                  onSuccess: () => toast.success(`${r.name} is back.`),
                })
              }
            >
              Restore
            </Button>
          </li>
        ))}
      </ul>
    </section>
  );
}

function StagesTable({
  stages,
  mutations: m,
}: {
  stages: Stage[];
  mutations: Mutations;
}) {
  const [order, setOrder] = useState<string[] | null>(null);
  const [removing, setRemoving] = useState<Stage | null>(null);
  const ids = order ?? stages.map((s) => s.id);
  const byId = new Map(stages.map((s) => [s.id, s]));
  const rows = ids.map((id) => byId.get(id)).filter(Boolean) as Stage[];

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  const onDragEnd = (e: DragEndEvent) => {
    if (!e.over || e.active.id === e.over.id) return;
    const next = arrayMove(
      ids,
      ids.indexOf(String(e.active.id)),
      ids.indexOf(String(e.over.id)),
    );
    setOrder(next);
    m.reorderStages.mutate(next, { onSettled: () => setOrder(null) });
  };

  return (
    <>
      {/* Outside the table: the drag context renders a hidden description
          element, which isn't allowed inside <table>. */}
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={onDragEnd}
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-[980px] border-collapse text-sm">
            <thead>
              <tr className="border-b text-left text-[13px] text-muted-foreground">
                <th className="w-7 py-2">
                  <span className="sr-only">Reorder</span>
                </th>
                <th className="px-2.5 py-2 font-medium">Name</th>
                <th className="px-2.5 py-2 font-medium">Kind</th>
                <th className="px-2.5 py-2 font-medium">Win chance</th>
                <th className="px-2.5 py-2 font-medium">Follow up after</th>
                <th className="px-2.5 py-2 font-medium">Moves here when</th>
                <th className="px-2.5 py-2 text-right font-medium">Deals</th>
                <th className="w-10">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <SortableContext items={ids} strategy={verticalListSortingStrategy}>
              <tbody>
                {rows.map((s) => (
                  <StageRow
                    key={s.id}
                    stage={s}
                    stages={stages}
                    m={m}
                    onRemove={() => setRemoving(s)}
                  />
                ))}
              </tbody>
            </SortableContext>
          </table>
        </div>
      </DndContext>
      <AddStage m={m} />
      <RemoveStageDialog
        stage={removing}
        stages={stages}
        mutations={m}
        onClose={() => setRemoving(null)}
      />
    </>
  );
}

function StageRow({
  stage,
  stages,
  m,
  onRemove,
}: {
  stage: Stage;
  stages: Stage[];
  m: Mutations;
  onRemove: () => void;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: stage.id });
  const [name, setName] = useState(stage.name);
  const [chance, setChance] = useState(String(stage.winProbability));
  const [days, setDays] = useState(
    stage.followUpDays === null ? "" : String(stage.followUpDays),
  );

  const save = (
    patch: Parameters<Mutations["updateStage"]["mutate"]>[0]["patch"],
  ) => m.updateStage.mutate({ stageId: stage.id, patch });

  const hasDeals = stage.dealCount > 0;
  const blocked = cantRemoveReason(stage, stages);
  const colors = stageColors(stages);

  return (
    <tr
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn(
        "border-b bg-background",
        isDragging && "relative z-10 shadow-lg",
      )}
    >
      <td className="py-2">
        <button
          type="button"
          aria-label={`Move ${stage.name}`}
          className="inline-flex h-8 w-7 cursor-grab items-center justify-center text-muted-foreground active:cursor-grabbing"
          {...attributes}
          {...listeners}
        >
          <GripVertical className="size-4" />
        </button>
      </td>
      <td className="px-2.5 py-2">
        <span className="flex items-center gap-2">
          <span
            aria-hidden
            className={cn("size-2 shrink-0 rounded-full", colors.get(stage.id))}
          />
          <input
            aria-label="Stage name"
            value={name}
            maxLength={60}
            onChange={(e) => setName(e.target.value)}
            onBlur={() => {
              const next = name.trim();
              if (!next) return setName(stage.name);
              if (next !== stage.name) save({ name: next });
            }}
            className="h-9 w-full min-w-[140px] rounded-md border bg-background px-2.5 outline-none focus:border-primary"
          />
        </span>
      </td>
      <td className="px-2.5 py-2">
        <Select
          value={stage.type}
          disabled={hasDeals}
          onValueChange={(v) => save({ type: v as StageType })}
        >
          <SelectTrigger
            className="h-9 w-[120px]"
            title={hasDeals ? "Move its deals out to change this" : undefined}
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {(Object.keys(STAGE_TYPE_LABELS) as StageType[]).map((t) => (
              <SelectItem key={t} value={t}>
                {STAGE_TYPE_LABELS[t]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </td>
      <td className="px-2.5 py-2">
        <div className="flex h-9 w-[84px] items-center rounded-md border px-2.5 focus-within:border-primary">
          <input
            aria-label="Win chance"
            inputMode="numeric"
            value={chance}
            onChange={(e) =>
              setChance(e.target.value.replace(/\D/g, "").slice(0, 3))
            }
            onBlur={() => {
              const n = Math.min(100, Number(chance || 0));
              setChance(String(n));
              if (n !== stage.winProbability) save({ winProbability: n });
            }}
            className="w-full min-w-0 bg-transparent tabular-nums outline-none"
          />
          <span className="text-muted-foreground">%</span>
        </div>
      </td>
      <td className="px-2.5 py-2">
        {stage.type === "open" ? (
          <div className="flex items-center gap-2 whitespace-nowrap">
            <div className="flex h-9 w-[92px] items-center rounded-md border px-2.5 focus-within:border-primary">
              <input
                aria-label="Follow-up days"
                inputMode="numeric"
                value={days}
                placeholder="—"
                onChange={(e) =>
                  setDays(e.target.value.replace(/\D/g, "").slice(0, 3))
                }
                onBlur={() => {
                  const n = days === "" ? null : Math.min(365, Number(days));
                  if (n !== stage.followUpDays) save({ followUpDays: n });
                }}
                className="w-full min-w-0 bg-transparent tabular-nums outline-none"
              />
              <span className="text-muted-foreground">days</span>
            </div>
            <label className="inline-flex items-center gap-1.5 text-[13px]">
              <input
                type="checkbox"
                checked={stage.followUpOnNeededBy}
                onChange={(e) => save({ followUpOnNeededBy: e.target.checked })}
                className="size-4 accent-[var(--primary)]"
              />
              or the needed-by date
            </label>
          </div>
        ) : (
          <span className="text-muted-foreground">
            {stage.type === "on_hold" ? "Depends on the reason" : "—"}
          </span>
        )}
      </td>
      <td className="px-2.5 py-2">
        {stage.type === "open" || stage.type === "won" ? (
          <Select
            value={stage.trigger ?? NO_TRIGGER}
            onValueChange={(v) =>
              save({ trigger: v === NO_TRIGGER ? null : (v as StageTrigger) })
            }
          >
            <SelectTrigger className="h-9 w-[214px] text-[13px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={NO_TRIGGER}>Only by hand</SelectItem>
              {(Object.keys(TRIGGER_LABELS) as StageTrigger[]).map((t) => (
                <SelectItem key={t} value={t}>
                  {TRIGGER_LABELS[t]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        ) : (
          // An event can't say why a deal is on hold or lost.
          <span className="text-muted-foreground">Only by hand</span>
        )}
      </td>
      <td className="px-2.5 py-2 text-right text-muted-foreground tabular-nums">
        {stage.dealCount}
      </td>
      <td className="py-2">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              aria-label={`More for ${stage.name}`}
              className="inline-flex size-8 items-center justify-center rounded-md text-muted-foreground hover:bg-muted"
            >
              <MoreHorizontal className="size-4" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {blocked ? (
              <Tooltip>
                <TooltipTrigger asChild>
                  <span>
                    <DropdownMenuItem disabled>Remove stage</DropdownMenuItem>
                  </span>
                </TooltipTrigger>
                <TooltipContent>{blocked}</TooltipContent>
              </Tooltip>
            ) : (
              <DropdownMenuItem
                variant="destructive"
                onSelect={() =>
                  hasDeals
                    ? onRemove()
                    : m.archiveStage.mutate(
                        { stageId: stage.id },
                        {
                          onSuccess: () =>
                            toast.success(`${stage.name} removed.`, {
                              action: {
                                label: "Undo",
                                onClick: () => m.restoreStage.mutate(stage.id),
                              },
                            }),
                        },
                      )
                }
              >
                {hasDeals ? "Remove stage…" : "Remove stage"}
              </DropdownMenuItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </td>
    </tr>
  );
}

function AddStage({ m }: { m: Mutations }) {
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState("");
  const [type, setType] = useState<StageType>("open");
  const [days, setDays] = useState("2");

  if (!adding) {
    return (
      <Button
        variant="outline"
        className="mt-3"
        onClick={() => setAdding(true)}
      >
        <Plus />
        Add stage
      </Button>
    );
  }

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    m.createStage.mutate(
      {
        name: name.trim(),
        type,
        followUpDays: type === "open" && days ? Number(days) : null,
      },
      {
        onSuccess: () => {
          setAdding(false);
          setName("");
          setType("open");
          setDays("2");
        },
      },
    );
  };

  return (
    <form
      onSubmit={submit}
      className="mt-3 flex flex-wrap items-center gap-2 rounded-[10px] border bg-muted px-3 py-2.5"
    >
      <input
        autoFocus
        aria-label="New stage name"
        placeholder="Stage name"
        value={name}
        maxLength={60}
        onChange={(e) => setName(e.target.value)}
        className="h-9 min-w-[180px] flex-1 rounded-md border bg-background px-2.5 outline-none focus:border-primary"
      />
      <Select value={type} onValueChange={(v) => setType(v as StageType)}>
        <SelectTrigger className="h-9 w-[120px] bg-background">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {(Object.keys(STAGE_TYPE_LABELS) as StageType[]).map((t) => (
            <SelectItem key={t} value={t}>
              {STAGE_TYPE_LABELS[t]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {type === "open" && (
        <div className="flex h-9 w-[150px] items-center gap-1.5 rounded-md border bg-background px-2.5">
          <span className="text-[13px] text-muted-foreground">After</span>
          <input
            aria-label="Follow-up days"
            inputMode="numeric"
            value={days}
            onChange={(e) =>
              setDays(e.target.value.replace(/\D/g, "").slice(0, 3))
            }
            className="w-full min-w-0 bg-transparent tabular-nums outline-none"
          />
          <span className="text-[13px] text-muted-foreground">days</span>
        </div>
      )}
      <Button type="submit" isLoading={m.createStage.isPending}>
        Add
      </Button>
      <Button type="button" variant="clean" onClick={() => setAdding(false)}>
        Cancel
      </Button>
    </form>
  );
}
