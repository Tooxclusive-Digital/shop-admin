"use client";

import { toast } from "sonner";
import { Switch } from "@/shared/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import {
  useAssignableUsers,
  usePipelineMutations,
} from "../hooks/use-pipeline";
import type { PipelineSummary, WebsiteLeads } from "../types/pipeline.type";

const NOBODY = "nobody";

/**
 * Whether the store's website quote requests open deals, in which
 * pipeline, and whose they are. One setting for the store, not per
 * pipeline: a request goes to one place. Contact form messages never open
 * deals: most aren't sales.
 */
export function WebsiteLeadsSettings({
  storeId,
  storeName,
  pipelines,
  value,
}: {
  storeId: string;
  storeName: string;
  pipelines: PipelineSummary[];
  value: WebsiteLeads;
}) {
  const pm = usePipelineMutations(storeId);
  const people = useAssignableUsers(storeId);
  const on = !!value.pipelineId;

  const save = (next: WebsiteLeads, done: string) =>
    pm.setWebsiteLeads.mutate(next, { onSuccess: () => toast.success(done) });

  return (
    <section aria-labelledby="s-website" className="mt-8">
      <h2 id="s-website" className="text-lg font-semibold">
        Website quote requests
      </h2>
      <p className="mb-2.5 text-sm text-muted-foreground">
        Quotes your customers ask for on {storeName}&apos;s website. Contact
        form messages don&apos;t open deals.
      </p>
      <div className="divide-y rounded-[10px] border">
        <Row
          label="Open a deal for each request"
          hint="At the first stage, with the quote's products and total and a follow-up. Someone who already has a live deal gets the request on that deal instead."
          htmlFor="website-leads"
        >
          <Switch
            id="website-leads"
            checked={on}
            disabled={pm.setWebsiteLeads.isPending}
            onCheckedChange={(checked) =>
              save(
                checked
                  ? { pipelineId: pipelines[0].id, ownerUserId: null }
                  : { pipelineId: null, ownerUserId: null },
                checked
                  ? "Website quote requests now open deals."
                  : "Website quote requests no longer open deals.",
              )
            }
          />
        </Row>

        {on && pipelines.length > 1 && (
          <Row label="Pipeline" hint="Where their deals open.">
            <Select
              value={value.pipelineId ?? undefined}
              onValueChange={(pipelineId) =>
                save(
                  { pipelineId, ownerUserId: value.ownerUserId },
                  `Website quote requests go to ${pipelines.find((p) => p.id === pipelineId)?.name ?? "that pipeline"}.`,
                )
              }
            >
              <SelectTrigger className="h-9 w-[220px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {pipelines.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Row>
        )}

        {on && (
          <Row
            label="Owner"
            hint="With nobody, they wait for someone who sees every deal to hand them out."
          >
            <Select
              value={value.ownerUserId ?? NOBODY}
              onValueChange={(v) => {
                const ownerUserId = v === NOBODY ? null : v;
                const name = people.data?.find((u) => u.id === v)?.name;
                save(
                  { pipelineId: value.pipelineId, ownerUserId },
                  name
                    ? `New website quote requests go to ${name}.`
                    : "New website quote requests go to nobody.",
                );
              }}
            >
              <SelectTrigger className="h-9 w-[220px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NOBODY}>Nobody</SelectItem>
                {(people.data ?? []).map((u) => (
                  <SelectItem key={u.id} value={u.id}>
                    {u.isYou ? `${u.name} (you)` : u.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Row>
        )}
      </div>
    </section>
  );
}

function Row({
  label,
  hint,
  htmlFor,
  children,
}: {
  label: string;
  hint: string;
  htmlFor?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-3.5">
      <div className="min-w-0 max-w-[560px] space-y-0.5">
        <label htmlFor={htmlFor} className="block text-sm font-medium">
          {label}
        </label>
        <p className="text-[14px] text-muted-foreground">{hint}</p>
      </div>
      {children}
    </div>
  );
}
