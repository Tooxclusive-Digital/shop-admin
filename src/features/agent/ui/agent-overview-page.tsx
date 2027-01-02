"use client";

import Link from "next/link";
import { formatDistanceToNow } from "date-fns";
import { Hand } from "lucide-react";
import PageHeader from "@/shared/ui/page-header";
import { Button } from "@/shared/ui/button";
import { SectionHeading } from "@/shared/ui/section-heading";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { agentPaths } from "../agent-paths";
import { agentStatus, answersOn } from "../agent-status";
import { useAgentSettings } from "../hooks/use-agent-settings";
import { useAgentOverview } from "../hooks/use-agent-overview";
import { useAgentQuestions } from "../hooks/use-agent-questions";
import { AgentFace } from "./agent-faces";

/** A reply time as people say it: "2.4 s", "850 ms". */
function seconds(ms: number | null) {
  if (ms == null) return "–";
  if (ms < 1000) return `${ms} ms`;
  return `${(ms / 1000).toFixed(1)} s`;
}

const ago = (iso: string) =>
  formatDistanceToNow(new Date(iso), { addSuffix: true });

/**
 * What the agent has done: whether customers can chat with it, how much
 * it has been tried, what it passed (or would pass) to the team, and what
 * it couldn't answer.
 */
export function AgentOverviewPage() {
  const { activeStoreId } = useStoreScope();
  const storeId = activeStoreId as string;
  const { data: settings } = useAgentSettings(storeId);
  const { data: overview } = useAgentOverview(settings ? storeId : undefined);
  const { data: questions } = useAgentQuestions(settings ? storeId : undefined);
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
            <Link href={agentPaths.settings}>Set up {name}</Link>
          </Button>
        </div>
      </div>
    );
  }

  const figures = overview
    ? [
        { label: "Test chats", value: overview.tried.conversations },
        { label: "Rated good", value: overview.rated.good },
        { label: "Rated bad", value: overview.rated.bad },
        { label: "Would pass to you", value: overview.handovers },
        { label: "Reply time", value: seconds(overview.replyMs) },
      ]
    : [];
  const unanswered = questions?.questions.slice(0, 5) ?? [];
  const status = agentStatus(settings);
  const headline = {
    live: `${name} is talking to customers`,
    paused: `${name} is paused`,
    testing: `${name} is in testing`,
  };
  const detail = {
    live: `${name} answers on ${answersOn(settings)} and passes chats to you in Chats when it needs someone.`,
    paused: `Your team answers every chat. Switch "${name} is answering" back on beside the menu to hand chats back.`,
    testing: `Customers can't chat with ${name} yet. Try ${name} and rate the replies, then switch on Website in Settings.`,
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Overview" />

      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-5 rounded-lg border p-4">
        <div className="min-w-0 max-w-md space-y-1">
          <p className="text-base font-semibold">{headline[status]}</p>
          <p className="text-sm text-muted-foreground">{detail[status]}</p>
          <div className="mt-2 flex gap-2">
            {status === "testing" ? (
              <Button asChild size="sm">
                <Link href={agentPaths.settings}>Switch on Website</Link>
              </Button>
            ) : (
              <Button asChild size="sm" variant="outline">
                <Link href="/chats">Open chats</Link>
              </Button>
            )}
            <Button asChild variant="outline" size="sm">
              <Link href={agentPaths.train}>Try {name}</Link>
            </Button>
          </div>
        </div>
        {overview && (
          <dl className="grid grid-cols-2 gap-y-4 sm:flex">
            {figures.map((f) => (
              <div
                key={f.label}
                className="sm:border-l sm:px-5 sm:first:border-l-0 sm:first:pl-0 sm:last:pr-0"
              >
                <dt className="text-xs text-muted-foreground">{f.label}</dt>
                <dd className="mt-0.5 text-lg font-semibold tabular-nums">
                  {f.value}
                </dd>
              </div>
            ))}
          </dl>
        )}
      </div>

      {overview && overview.recentHandovers.length > 0 && (
        <div className="rounded-lg border p-4">
          <SectionHeading>
            {overview.live ? "Needs you" : `What ${name} would pass to you`}
          </SectionHeading>
          <ul className="mt-1 divide-y">
            {overview.recentHandovers.map((h) => (
              <li key={h.id} className="space-y-1 py-3">
                <p className="text-sm">&ldquo;{h.customerMessage}&rdquo;</p>
                <p className="flex items-start gap-1.5 text-sm text-amber-700 dark:text-amber-400">
                  <Hand className="mt-0.5 size-3.5 shrink-0" />
                  {h.reason}
                </p>
                <p className="text-xs text-muted-foreground">
                  {h.channel === "try" ? "In Try · " : ""}
                  {ago(h.createdAt)}
                </p>
              </li>
            ))}
          </ul>
        </div>
      )}

      {unanswered.length > 0 && (
        <div className="rounded-lg border p-4">
          <SectionHeading>
            <span className="flex items-baseline justify-between gap-4">
              What {name} couldn&apos;t answer
              <Link
                href={agentPaths.train}
                className="shrink-0 text-sm font-medium text-primary hover:underline"
              >
                Teach {name}
              </Link>
            </span>
          </SectionHeading>
          <table className="mt-1 w-full text-sm">
            <thead>
              <tr className="border-b text-left text-xs text-muted-foreground">
                <th className="py-2 font-normal">Question</th>
                <th className="w-20 py-2 text-right font-normal">Asked</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {unanswered.map((q) => (
                <tr key={q.logIds[0]}>
                  <td className="py-2.5 pr-4">
                    <p className="line-clamp-1">{q.question}</p>
                    <p className="text-xs text-muted-foreground">
                      {q.why === "bad_reply"
                        ? "You rated the reply bad"
                        : overview?.live
                          ? "Passed to you"
                          : "Would pass to you"}{" "}
                      · {ago(q.lastAskedAt)}
                    </p>
                  </td>
                  <td className="py-2.5 text-right tabular-nums">{q.asked}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
