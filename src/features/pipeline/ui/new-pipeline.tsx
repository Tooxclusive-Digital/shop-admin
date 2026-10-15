"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Kanban } from "lucide-react";
import { cn } from "@/lib/utils";
import { BackButton } from "@/shared/ui/back-button";
import { Button } from "@/shared/ui/button";
import { EmptyState } from "@/shared/ui/empty-state";
import { FormActionBar } from "@/shared/ui/form-action-bar";
import Loading from "@/shared/ui/loading";
import PageHeader from "@/shared/ui/page-header";
import { useAuthPermissions } from "@/lib/auth/use-permissions";
import { hasPermission } from "@/lib/auth/has-permission";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { useAccessibleStores } from "@/features/settings/stores/core/hooks/use-accessible-stores";
import { colorsInOrder } from "../config/stage-colors";
import { usePipeline, usePipelineMutations } from "../hooks/use-pipeline";
import type { PipelineTemplate } from "../types/pipeline.type";

/**
 * Another pipeline for the store: a name, and the stages to start with,
 * from any template or copied from one of the store's pipelines. A page
 * rather than a dialog: the templates run longer than one screen.
 */
export function NewPipeline() {
  const router = useRouter();
  const { permissions } = useAuthPermissions();
  const canSettings = hasPermission(permissions, ["deals.settings"]);
  const { activeStoreId } = useStoreScope();
  const { data: stores = [] } = useAccessibleStores();
  const storeName =
    stores.find((s: { id: string }) => s.id === activeStoreId)?.name ??
    "this store";
  const pipeline = usePipeline(activeStoreId);
  const m = usePipelineMutations(activeStoreId);

  const [name, setName] = useState("");
  const [from, setFrom] = useState<
    { kind: "template"; key: string } | { kind: "copy"; id: string } | null
  >(null);

  if (!activeStoreId || pipeline.isLoading) return <Loading />;
  if (!canSettings || !pipeline.data?.isSetUp) {
    return (
      <>
        <BackButton href="/sales/pipeline" label="Pipeline" />
        <PageHeader title="New pipeline" />
        <EmptyState
          icon={<Kanban />}
          title={
            canSettings
              ? "Set up the first pipeline first"
              : "Only someone who manages the pipeline can add one"
          }
          description={
            canSettings
              ? "Open Pipeline and pick how this store sells."
              : "Ask the owner or a manager."
          }
          primaryAction={{ label: "Go to Pipeline", href: "/sales/pipeline" }}
        />
      </>
    );
  }

  const { templates, pipelines } = pipeline.data;
  const picked =
    from ??
    // Nothing picked yet: the template the store's first pipeline used.
    ({ kind: "template", key: pipelines[0]?.templateKey } as const);

  const submit = () => {
    if (!name.trim() || !picked) return;
    m.createPipeline.mutate(
      {
        name: name.trim(),
        ...(picked.kind === "template"
          ? { templateKey: picked.key }
          : { copyFromPipelineId: picked.id }),
      },
      {
        onSuccess: (data) =>
          router.push(`/sales/pipeline?pipeline=${data.pipelineId}`),
      },
    );
  };

  return (
    <section className="max-w-[1080px] space-y-4">
      <BackButton href="/sales/pipeline" label="Pipeline" />
      <PageHeader
        title="New pipeline"
        description={`For ${storeName}. A board of its own, with its own stages and deals.`}
      />

      <label className="flex max-w-md flex-col gap-1.5">
        <span className="text-sm font-semibold">Name</span>
        <input
          autoFocus
          value={name}
          maxLength={60}
          placeholder="e.g. Hotels and corporate"
          onChange={(e) => setName(e.target.value)}
          className="h-10 rounded-md border bg-background px-3 text-sm outline-none focus:border-primary"
        />
      </label>

      <div>
        <h2 className="text-base font-semibold">Start from</h2>
        <p className="mb-3 text-sm text-muted-foreground">
          Every stage can be renamed, added or removed afterwards, right on the
          board.
        </p>
        <div
          role="radiogroup"
          aria-label="Template"
          className="grid gap-3 md:grid-cols-2"
        >
          {templates.map((t) => (
            <TemplateCard
              key={t.key}
              template={t}
              picked={picked.kind === "template" && picked.key === t.key}
              onPick={() => setFrom({ kind: "template", key: t.key })}
            />
          ))}
        </div>
      </div>

      <div>
        <h2 className="text-base font-semibold">Or copy one of yours</h2>
        <p className="mb-3 text-sm text-muted-foreground">
          Its stages and follow-up days, without its deals.
        </p>
        <div className="flex flex-wrap gap-2">
          {pipelines.map((p) => {
            const on = picked.kind === "copy" && picked.id === p.id;
            return (
              <button
                key={p.id}
                type="button"
                aria-pressed={on}
                onClick={() => setFrom({ kind: "copy", id: p.id })}
                className={cn(
                  "h-[38px] rounded-md border px-3.5 text-sm font-semibold transition-colors",
                  on
                    ? "border-primary bg-primary/10 text-primary"
                    : "hover:bg-muted",
                )}
              >
                {p.name}
              </button>
            );
          })}
        </div>
      </div>

      <FormActionBar>
        <Button
          onClick={submit}
          disabled={!name.trim()}
          isLoading={m.createPipeline.isPending}
        >
          Create pipeline
        </Button>
        <Button
          variant="outline"
          onClick={() => router.push("/sales/pipeline")}
        >
          Cancel
        </Button>
      </FormActionBar>
    </section>
  );
}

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
