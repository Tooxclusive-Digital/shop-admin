"use client";

import { useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, Kanban } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { BackButton } from "@/shared/ui/back-button";
import { Button } from "@/shared/ui/button";
import { EmptyState } from "@/shared/ui/empty-state";
import { FormActionBar } from "@/shared/ui/form-action-bar";
import Loading from "@/shared/ui/loading";
import PageHeader from "@/shared/ui/page-header";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { useAuthPermissions } from "@/lib/auth/use-permissions";
import { hasPermission } from "@/lib/auth/has-permission";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { colorsInOrder, stageColors } from "../config/stage-colors";
import { usePipeline, usePipelineMutations } from "../hooks/use-pipeline";
import type {
  PipelineTemplate,
  Stage,
  StageType,
  TemplateStage,
} from "../types/pipeline.type";
import { TemplateCard } from "./template-card";

const LIVE: StageType[] = ["open", "on_hold"];
const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

/** The template stages a current stage's deals may go to. */
function allowedTargets(stage: Stage, template: PipelineTemplate) {
  return template.stages.filter(
    (t) =>
      t.type === stage.type || (LIVE.includes(stage.type) && t.type === "open"),
  );
}

/**
 * Where a stage's deals go by default: the stage in the same place along
 * the template's flow, or the template's own on hold, won or lost.
 */
function defaultTarget(
  stage: Stage,
  stages: Stage[],
  template: PipelineTemplate,
): TemplateStage | undefined {
  const allowed = allowedTargets(stage, template);
  if (stage.type !== "open") {
    return allowed.find((t) => t.type === stage.type) ?? allowed[0];
  }
  const open = stages.filter((s) => s.type === "open");
  const flow = template.stages.filter((t) => t.type === "open");
  const i = Math.min(open.indexOf(stage), flow.length - 1);
  return flow[Math.max(i, 0)];
}

/**
 * Gives a pipeline a template's stages. Stages with the same name stay,
 * with their deals; the rest go, their deals moving where the merchant
 * says first. Nothing is deleted: a stage that goes can be restored.
 */
export function ChangeTemplate() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { permissions } = useAuthPermissions();
  const canSettings = hasPermission(permissions, ["deals.settings"]);
  const { activeStoreId } = useStoreScope();
  const pipeline = usePipeline(activeStoreId, searchParams.get("pipeline"));
  const m = usePipelineMutations(activeStoreId);

  const [templateKey, setTemplateKey] = useState<string | null>(null);
  const [picking, setPicking] = useState(true);
  const [chosen, setChosen] = useState<Record<string, string>>({});

  const data = pipeline.data?.isSetUp ? pipeline.data : null;
  const stages = useMemo(() => data?.stages ?? [], [data?.stages]);
  const template = data?.templates.find((t) => t.key === templateKey);

  if (!activeStoreId || pipeline.isLoading) return <Loading />;
  if (!canSettings || !data) {
    return (
      <>
        <BackButton href="/sales/pipeline/settings" label="Pipelines" />
        <PageHeader title="Change template" />
        <EmptyState
          icon={<Kanban />}
          title="Only someone who manages the pipeline can change it"
          description="Ask the owner or a manager."
          primaryAction={{ label: "Go to Pipeline", href: "/sales/pipeline" }}
        />
      </>
    );
  }

  const current = data.pipelines.find((p) => p.id === data.pipelineId);
  const back = `/sales/pipeline/settings?pipeline=${data.pipelineId}`;
  const colors = stageColors(stages);

  // What happens to each current stage under the chosen template.
  const rows = template
    ? stages.map((s) => {
        const keeps = template.stages.some((t) => same(t.name, s.name));
        const options = allowedTargets(s, template);
        const target =
          options.find((t) => same(t.name, chosen[s.id] ?? "")) ??
          defaultTarget(s, stages, template);
        return { stage: s, keeps, options, target };
      })
    : [];
  const leaving = rows.filter((r) => !r.keeps);
  const moving = leaving.filter((r) => r.stage.dealCount > 0);
  const movingDeals = moving.reduce((n, r) => n + r.stage.dealCount, 0);
  const added = template
    ? template.stages.filter((t) => !stages.some((s) => same(s.name, t.name)))
    : [];
  const stuck = moving.some((r) => !r.target);
  const templateColors = template
    ? colorsInOrder(template.stages.map((t) => t.type))
    : [];

  const submit = () => {
    if (!template || stuck) return;
    m.applyTemplate.mutate(
      {
        pipelineId: data.pipelineId,
        templateKey: template.key,
        moves: moving.map((r) => ({
          fromStageId: r.stage.id,
          toStageName: r.target!.name,
        })),
      },
      {
        onSuccess: () => {
          toast.success(
            `${current?.name ?? "The pipeline"} now uses ${template.name}.`,
          );
          router.push(`/sales/pipeline?pipeline=${data.pipelineId}`);
        },
      },
    );
  };

  return (
    <section className="max-w-[1000px] space-y-5">
      <BackButton href={back} label="Pipelines" />
      <PageHeader
        title={`Change ${current?.name ?? "the pipeline"}'s template`}
        description="Its stages become the template's. Nothing is deleted: a stage that goes can be restored."
      />

      {template && !picking ? (
        <section className="rounded-[10px] border p-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="text-[12.5px] text-muted-foreground">
                Template
              </div>
              <div className="mt-0.5 font-semibold">{template.name}</div>
            </div>
            <button
              type="button"
              onClick={() => setPicking(true)}
              className="text-[13.5px] font-semibold text-primary hover:underline"
            >
              Pick another
            </button>
          </div>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {template.stages.map((t, i) => (
              <span
                key={t.name}
                className="inline-flex h-[26px] items-center gap-1.5 rounded-md bg-muted px-2 text-[12.5px]"
              >
                <span
                  aria-hidden
                  className={cn("size-[7px] rounded-full", templateColors[i])}
                />
                {t.name}
              </span>
            ))}
          </div>
        </section>
      ) : (
        <div>
          <h2 className="mb-3 text-base font-semibold">Pick a template</h2>
          <div
            role="radiogroup"
            aria-label="Template"
            className="grid gap-3 md:grid-cols-2"
          >
            {data.templates.map((t) => (
              <TemplateCard
                key={t.key}
                template={t}
                picked={t.key === templateKey}
                onPick={() => {
                  setTemplateKey(t.key);
                  setChosen({});
                  setPicking(false);
                }}
              />
            ))}
          </div>
        </div>
      )}

      {template && !picking && (
        <>
          <div>
            <h2 className="text-base font-semibold">Where the deals go</h2>
            <p className="mb-3 text-sm text-muted-foreground">
              A stage with the same name in both stays as it is, with its deals.
              For the rest, pick where their deals go.
            </p>
            <div className="overflow-x-auto rounded-[10px] border">
              <table className="w-full min-w-[640px] border-collapse text-sm">
                <thead>
                  <tr className="text-left text-[13px] text-muted-foreground">
                    <th className="px-3.5 py-2.5 font-medium">
                      {current?.name ?? "Now"} now
                    </th>
                    <th className="px-3.5 py-2.5 text-right font-medium">
                      Deals
                    </th>
                    <th className="w-8">
                      <span className="sr-only">Goes to</span>
                    </th>
                    <th className="px-3.5 py-2.5 font-medium">
                      After the change
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.stage.id} className="border-t">
                      <td className="px-3.5 py-2.5">
                        <span className="inline-flex items-center gap-2 font-medium">
                          <span
                            aria-hidden
                            className={cn(
                              "size-2 rounded-full",
                              colors.get(r.stage.id),
                            )}
                          />
                          {r.stage.name}
                        </span>
                      </td>
                      <td className="px-3.5 py-2.5 text-right text-muted-foreground tabular-nums">
                        {r.stage.dealCount}
                      </td>
                      <td className="text-center text-muted-foreground">
                        <ArrowRight className="inline size-3.5" aria-hidden />
                      </td>
                      <td className="px-3.5 py-2">
                        {r.keeps ? (
                          <span className="text-[13.5px] text-muted-foreground">
                            Stays as it is
                          </span>
                        ) : r.stage.dealCount === 0 ? (
                          <span className="text-[13.5px] text-muted-foreground">
                            Removed (no deals)
                          </span>
                        ) : r.options.length ? (
                          <Select
                            value={r.target?.name}
                            onValueChange={(v) =>
                              setChosen((c) => ({ ...c, [r.stage.id]: v }))
                            }
                          >
                            <SelectTrigger
                              aria-label={`Where ${r.stage.name}'s deals go`}
                              className="h-9 w-[240px]"
                            >
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {r.options.map((t) => (
                                <SelectItem key={t.name} value={t.name}>
                                  {t.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        ) : (
                          <span className="text-[13.5px] text-destructive">
                            No stage of this kind in the template
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="space-y-0.5 rounded-[10px] bg-muted px-4 py-3.5 text-sm leading-relaxed">
            {added.length > 0 && (
              <p>
                <strong className="font-semibold">Adds</strong>{" "}
                {listOf(added.map((t) => t.name))}.
              </p>
            )}
            {leaving.length > 0 && (
              <p>
                <strong className="font-semibold">Removes</strong>{" "}
                {listOf(leaving.map((r) => r.stage.name))}
                {movingDeals > 0
                  ? `, once their ${movingDeals} ${movingDeals === 1 ? "deal has" : "deals have"} moved`
                  : ""}
                . You can restore them from Settings → Pipelines.
              </p>
            )}
            {!added.length && !leaving.length && (
              <p>The stages already match this template.</p>
            )}
            {movingDeals > 0 && (
              <p className="text-muted-foreground">
                Each moved deal gets a line on its timeline. Follow-ups stay as
                they are.
              </p>
            )}
          </div>
        </>
      )}

      <FormActionBar>
        <Button
          onClick={submit}
          disabled={!template || picking || stuck}
          isLoading={m.applyTemplate.isPending}
        >
          Change template
        </Button>
        <Button variant="outline" onClick={() => router.push(back)}>
          Cancel
        </Button>
      </FormActionBar>
    </section>
  );
}

function listOf(names: string[]) {
  if (names.length <= 1) return names.join("");
  return `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}
