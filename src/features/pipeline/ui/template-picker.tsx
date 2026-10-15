"use client";

import { useState } from "react";
import { Kanban } from "lucide-react";
import { Button } from "@/shared/ui/button";
import PageHeader from "@/shared/ui/page-header";
import { EmptyState } from "@/shared/ui/empty-state";
import { cn } from "@/lib/utils";
import { STAGE_TYPE_LABELS, TRIGGER_LABELS } from "../config/pipeline-labels";
import type { PipelineTemplate, TemplateStage } from "../types/pipeline.type";

type Props = {
  storeName: string;
  templates: PipelineTemplate[];
  suggestedKey: string;
  canSetUp: boolean;
  isSubmitting: boolean;
  onSetUp: (templateKey: string) => void;
};

// The suggestion is labelled with the industry it came from.
const SUGGESTION_REASON: Record<string, string> = {
  home_furnishings: "Matches your industry, Home & Living",
};

function followUpText(s: TemplateStage) {
  if (s.type === "on_hold") return "Depends on the reason";
  if (s.type === "won") {
    const after = s.afterWonFollowUps ?? [];
    return after.length
      ? after
          .map((a, i) => {
            const title = i === 0 ? a.title : a.title.toLowerCase();
            return `${title} at ${a.days} days`;
          })
          .join(", ")
      : "—";
  }
  if (s.type === "lost") return "—";
  if (s.followUpOnNeededBy) return "The needed-by date";
  return s.followUpDays === 1 ? "1 day" : `${s.followUpDays} days`;
}

/**
 * "How does this store sell?" The first time anyone opens Pipeline for a
 * store. Picking a template creates its stages once; after that they're
 * the merchant's to change.
 */
export function TemplatePicker({
  storeName,
  templates,
  suggestedKey,
  canSetUp,
  isSubmitting,
  onSetUp,
}: Props) {
  // Suggested first, then the rest in the order the code lists them.
  const ordered = [
    ...templates.filter((t) => t.key === suggestedKey),
    ...templates.filter((t) => t.key !== suggestedKey),
  ];
  const [picked, setPicked] = useState(suggestedKey);
  const template = ordered.find((t) => t.key === picked) ?? ordered[0];

  if (!canSetUp) {
    return (
      <>
        <PageHeader title="Pipeline" />
        <EmptyState
          icon={<Kanban />}
          title="This store's pipeline isn't set up yet"
          description="Someone who manages the pipeline, usually the owner or a manager, picks its stages the first time they open it."
        />
      </>
    );
  }

  const flow = (t: PipelineTemplate) =>
    t.stages
      .filter((s) => s.type === "open" || s.type === "won")
      .map((s) => s.name)
      .join(" → ");

  return (
    <>
      <PageHeader
        title={`How does ${storeName} sell?`}
        description="Pick the stages closest to how you work. You can rename, reorder, add or remove any of them later."
      />

      <div className="mt-2 flex flex-wrap items-start gap-8">
        <fieldset className="min-w-0 max-w-[520px] flex-[1_1_400px] overflow-hidden rounded-[10px] border">
          <legend className="sr-only">Template</legend>
          {ordered.map((t, i) => {
            const checked = t.key === picked;
            const reason =
              t.key === suggestedKey ? SUGGESTION_REASON[t.key] : null;
            return (
              <label
                key={t.key}
                className={cn(
                  "flex cursor-pointer gap-3 px-4 py-3.5",
                  i > 0 && "border-t",
                  checked && "bg-primary/10",
                )}
              >
                <input
                  type="radio"
                  name="template"
                  checked={checked}
                  onChange={() => setPicked(t.key)}
                  className="mt-0.5 size-4 accent-[var(--primary)]"
                />
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-baseline gap-x-2">
                    <span
                      className={cn(
                        "text-[14.5px] font-semibold",
                        checked && "text-primary",
                      )}
                    >
                      {t.name}
                    </span>
                    {reason && (
                      <span className="text-[12.5px] text-primary">
                        {reason}
                      </span>
                    )}
                  </span>
                  <span className="mt-0.5 block text-[13px] text-muted-foreground">
                    {flow(t)}
                  </span>
                </span>
              </label>
            );
          })}
        </fieldset>

        <section
          aria-labelledby="template-preview"
          className="min-w-0 flex-[999_1_480px]"
        >
          <h2 id="template-preview" className="text-lg font-semibold">
            {template.name}
          </h2>
          <p className="mt-1 mb-3.5 text-[13.5px] text-muted-foreground">
            {template.stages.length} stages. A walk-in who buys on the spot is
            an order, not a deal.
          </p>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[420px] border-collapse text-sm">
              <thead>
                <tr className="border-b text-left text-[13px] text-muted-foreground">
                  <th className="py-2 pr-3 font-medium">Stage</th>
                  <th className="px-3 py-2 font-medium">Kind</th>
                  <th className="px-3 py-2 font-medium">Follow up after</th>
                  <th className="py-2 pl-3 font-medium">Moves here when</th>
                </tr>
              </thead>
              <tbody>
                {template.stages.map((s) => (
                  <tr key={s.name} className="border-b last:border-0">
                    <td className="py-2.5 pr-3 font-semibold">{s.name}</td>
                    <td className="px-3 py-2.5 text-muted-foreground">
                      {STAGE_TYPE_LABELS[s.type]}
                    </td>
                    <td className="px-3 py-2.5">{followUpText(s)}</td>
                    <td className="py-2.5 pl-3 text-muted-foreground">
                      {s.trigger ? TRIGGER_LABELS[s.trigger] : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Button
            className="mt-5"
            onClick={() => onSetUp(template.key)}
            isLoading={isSubmitting}
          >
            Use these stages
          </Button>
        </section>
      </div>
    </>
  );
}
