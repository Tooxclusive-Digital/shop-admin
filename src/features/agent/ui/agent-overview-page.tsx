"use client";

import Link from "next/link";
import { formatDistanceToNow } from "date-fns";
import PageHeader from "@/shared/ui/page-header";
import { Button } from "@/shared/ui/button";
import { SectionHeading } from "@/shared/ui/section-heading";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { useAgentSettings } from "../hooks/use-agent-settings";
import { useAgentOverview } from "../hooks/use-agent-overview";
import { AgentFace } from "./agent-faces";

/**
 * What the agent has done. Until customers can chat with it (the
 * storefront chat), that's the merchant's own Try chats: how much it has
 * been tried, how its replies were rated, which ones were bad, and what
 * it would have passed to them.
 */
export function AgentOverviewPage() {
  const { activeStoreId } = useStoreScope();
  const storeId = activeStoreId as string;
  const { data: settings } = useAgentSettings(storeId);
  const { data: overview } = useAgentOverview(settings ? storeId : undefined);
  const name = settings?.name ?? "Temi";

  if (!settings) {
    return (
      <div>
        <PageHeader title="Overview" />
        <div className="flex flex-col items-center gap-4 rounded-lg border px-6 py-16 text-center">
          <div className="flex items-center gap-2">
            <AgentFace persona="woman" size={56} />
            <AgentFace persona="man" size={56} />
          </div>
          <div className="space-y-1">
            <p className="text-base font-semibold">
              Meet {name}, your shop&apos;s assistant
            </p>
            <p className="mx-auto max-w-md text-sm text-muted-foreground">
              {name} answers customers from your products, prices, stock and
              delivery, sends checkout links, and passes anything sensitive to
              you.
            </p>
          </div>
          <Button asChild>
            <Link href="/temi/settings">Set up {name}</Link>
          </Button>
        </div>
      </div>
    );
  }

  const figures = overview
    ? [
        { label: "Test chats", value: overview.tried.conversations },
        { label: "Messages", value: overview.tried.messages },
        { label: "Rated good", value: overview.rated.good },
        { label: "Rated bad", value: overview.rated.bad },
        { label: "Would pass to you", value: overview.handovers },
      ]
    : [];

  return (
    <div className="space-y-6">
      <PageHeader title="Overview" />

      <div className="flex flex-wrap items-center gap-4 rounded-lg border p-4">
        <AgentFace persona={settings.persona} size={44} />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold">
            {overview?.live
              ? `${name} is talking to customers`
              : `${name} is in testing`}
          </p>
          <p className="text-sm text-muted-foreground">
            {overview?.live
              ? "Chats and sales from them show here."
              : `Customers can't chat with ${name} yet. Try ${name} and rate the replies; the chat on your website comes next.`}
          </p>
        </div>
        <Button asChild variant="outline">
          <Link href="/temi/train">Try {name}</Link>
        </Button>
      </div>

      {overview && (
        <div className="rounded-lg border p-4">
          <SectionHeading>Last {overview.days} days</SectionHeading>
          <dl className="mt-3 grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-5">
            {figures.map((f) => (
              <div key={f.label}>
                <dt className="text-xs text-muted-foreground">{f.label}</dt>
                <dd className="mt-1 text-xl font-semibold tabular-nums">
                  {f.value}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      )}

      {overview && overview.badReplies.length > 0 && (
        <div className="rounded-lg border p-4">
          <SectionHeading>Replies you rated bad</SectionHeading>
          <ul className="mt-2 divide-y">
            {overview.badReplies.map((r) => (
              <li key={r.id} className="space-y-1 py-3">
                <p className="text-sm">
                  <span className="text-muted-foreground">Customer: </span>
                  {r.customerMessage}
                </p>
                <p className="line-clamp-2 text-sm">
                  <span className="text-muted-foreground">{name}: </span>
                  {r.agentReply}
                </p>
                <p className="text-xs text-muted-foreground">
                  {formatDistanceToNow(new Date(r.createdAt), {
                    addSuffix: true,
                  })}
                </p>
              </li>
            ))}
          </ul>
          <p className="mt-1 text-xs text-muted-foreground">
            Add what was missing to What {name} should know on{" "}
            <Link href="/temi/train" className="text-primary underline">
              Train
            </Link>
            , then try it again.
          </p>
        </div>
      )}

      {overview && overview.recentHandovers.length > 0 && (
        <div className="rounded-lg border p-4">
          <SectionHeading>What {name} would pass to you</SectionHeading>
          <ul className="mt-2 divide-y">
            {overview.recentHandovers.map((h) => (
              <li key={h.id} className="space-y-1 py-3">
                <p className="text-sm font-medium">{h.reason}</p>
                <p className="text-sm text-muted-foreground">
                  &ldquo;{h.customerMessage}&rdquo;
                  {h.channel === "try" ? " · in Try" : ""} ·{" "}
                  {formatDistanceToNow(new Date(h.createdAt), {
                    addSuffix: true,
                  })}
                </p>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
