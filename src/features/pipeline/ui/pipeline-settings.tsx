"use client";

import { useState } from "react";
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
import { usePipeline, useStageMutations } from "../hooks/use-pipeline";
import { STAGE_TYPE_LABELS } from "../config/pipeline-labels";
import type { Stage, StageType } from "../types/pipeline.type";

export function PipelineSettings() {
  const { permissions } = useAuthPermissions();
  const canSettings = hasPermission(permissions, ["deals.settings"]);
  const { activeStoreId } = useStoreScope();
  const { data: stores = [] } = useAccessibleStores();
  const storeName =
    stores.find((s: { id: string }) => s.id === activeStoreId)?.name ??
    "this store";
  const pipeline = usePipeline(activeStoreId);
  const m = useStageMutations(activeStoreId);

  if (!activeStoreId || pipeline.isLoading) return <Loading />;

  if (!canSettings || !pipeline.data?.isSetUp) {
    return (
      <>
        <BackButton href="/sales/pipeline" label="Pipeline" />
        <PageHeader title="Pipeline settings" />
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

  return (
    <section className="max-w-[1080px]">
      <BackButton href="/sales/pipeline" label="Pipeline" />
      <PageHeader
        title="Pipeline settings"
        description={`For ${storeName}. Each store has its own stages, and changes save as you make them.`}
      />
      <StagesTable stages={pipeline.data.stages} mutations={m} />
    </section>
  );
}

type Mutations = ReturnType<typeof useStageMutations>;

function StagesTable({
  stages,
  mutations: m,
}: {
  stages: Stage[];
  mutations: Mutations;
}) {
  const [order, setOrder] = useState<string[] | null>(null);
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
    <section aria-labelledby="s-stages">
      <h2 id="s-stages" className="mb-2.5 text-lg font-semibold">
        Stages
      </h2>
      {/* Outside the table: the drag context renders a hidden description
          element, which isn't allowed inside <table>. */}
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={onDragEnd}
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] border-collapse text-sm">
            <thead>
              <tr className="border-b text-left text-[13px] text-muted-foreground">
                <th className="w-7 py-2">
                  <span className="sr-only">Reorder</span>
                </th>
                <th className="px-2.5 py-2 font-medium">Name</th>
                <th className="px-2.5 py-2 font-medium">Kind</th>
                <th className="px-2.5 py-2 font-medium">Win chance</th>
                <th className="px-2.5 py-2 font-medium">Follow up after</th>
                <th className="px-2.5 py-2 text-right font-medium">Deals</th>
                <th className="w-10">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <SortableContext items={ids} strategy={verticalListSortingStrategy}>
              <tbody>
                {rows.map((s) => (
                  <StageRow key={s.id} stage={s} m={m} />
                ))}
              </tbody>
            </SortableContext>
          </table>
        </div>
      </DndContext>
      <AddStage m={m} />
    </section>
  );
}

function StageRow({ stage, m }: { stage: Stage; m: Mutations }) {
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
          <div className="flex flex-wrap items-center gap-2">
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
            {hasDeals ? (
              <Tooltip>
                <TooltipTrigger asChild>
                  <span>
                    <DropdownMenuItem disabled>Remove stage</DropdownMenuItem>
                  </span>
                </TooltipTrigger>
                <TooltipContent>
                  Move its {stage.dealCount}{" "}
                  {stage.dealCount === 1 ? "deal" : "deals"} to another stage
                  first
                </TooltipContent>
              </Tooltip>
            ) : (
              <DropdownMenuItem
                className="text-destructive"
                onSelect={() => m.archiveStage.mutate(stage.id)}
              >
                Remove stage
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
