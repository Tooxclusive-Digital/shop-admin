"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { isAxiosError } from "axios";
import { ChevronLeft } from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/shared/ui/badge";
import { Switch } from "@/shared/ui/switch";
import Loading from "@/shared/ui/loading";
import { EmptyState } from "@/shared/ui/empty-state";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { useEffect } from "react";
import { agentPaths } from "../agent-paths";
import { agentStatus, agentStatusLabel } from "../agent-status";
import {
  useAgentSettings,
  useSetAgentPaused,
} from "../hooks/use-agent-settings";
import { useAgentQuestions } from "../hooks/use-agent-questions";
import { AgentFace } from "./agent-faces";

const SECTIONS = [
  { label: "Overview", href: agentPaths.overview },
  { label: "Train", href: agentPaths.train },
  { label: "Settings", href: agentPaths.settings },
] as const;

/**
 * Temi's section, a settings page since 2026-12-06: the settings list
 * stays in the admin's sidebar, and from xl up Temi's own menu sits beside
 * the page, the way the AI Assistant's chats do. Below that (no room for
 * both columns) the menu is a row of tabs.
 */
export function AgentShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { activeStoreId } = useStoreScope();
  const storeId = activeStoreId ?? undefined;
  const { data: settings, isPending, error } = useAgentSettings(storeId);
  const name = settings?.name ?? "Temi";
  // Asked once it's set up: how many questions wait on Train.
  const { data: questions } = useAgentQuestions(settings ? storeId : undefined);
  const setPaused = useSetAgentPaused(storeId);
  // Where customers can reach it, and whether it's answering there.
  const onChannel = (settings?.channels.length ?? 0) > 0;
  const status = settings ? agentStatus(settings) : null;
  const counts: Record<string, number> = {
    [agentPaths.train]: questions?.total ?? 0,
  };

  const body = !storeId ? (
    <EmptyState
      title="Choose a store"
      description="Your assistant is set up for each store. Pick one in the store switcher."
    />
  ) : isAxiosError(error) && error.response?.status === 403 ? (
    <EmptyState
      title="Only owners and managers can set this up"
      description="Ask the store's owner to give you the manager role."
    />
  ) : isPending ? (
    <Loading />
  ) : (
    children
  );

  const active = (href: string) =>
    href === agentPaths.overview
      ? pathname === agentPaths.overview
      : !!pathname?.startsWith(href);

  // The tab reads as the agent's own name once it's known; the pages'
  // metadata can only say "Sales agent".
  const section = SECTIONS.find((s) => active(s.href))?.label;
  useEffect(() => {
    if (!settings?.name) return;
    document.title = `${section && section !== "Overview" ? `${section} · ` : ""}${settings.name} | SalesCenta`;
  }, [settings?.name, section]);

  return (
    <div className="xl:flex">
      {/* A tinted column from the top bar to the foot of the window, like
          the AI Assistant's chats, so it reads apart from the main
          sidebar. The negative margins undo the page's padding; it sticks
          under the top bar (fixed, 48px) as the page scrolls. */}
      <aside
        aria-label={name}
        className="sticky top-12 hidden h-[calc(100dvh-48px)] w-56 shrink-0 flex-col border-r border-border bg-side-panel px-3 pt-[22px] xl:-mb-6 xl:-ml-5 xl:-mt-[22px] xl:flex"
      >
        <div className="flex items-center gap-2.5 pl-1">
          {/* The woman's face until the merchant chooses. */}
          <AgentFace
            persona={settings?.persona ?? "woman"}
            size={36}
            className="shrink-0"
          />
          <div className="min-w-0">
            <h2 className="truncate text-[15px] font-semibold tracking-tight text-foreground">
              {name}
            </h2>
            {settings && (
              <p className="flex items-start gap-1.5 text-xs text-muted-foreground">
                <span
                  aria-hidden
                  className={cn(
                    "mt-[5px] size-1.5 shrink-0 rounded-full",
                    status === "live" ? "bg-emerald-500" : "bg-amber-500",
                  )}
                />
                {agentStatusLabel(settings)}
              </p>
            )}
          </div>
        </div>
        <nav className="mt-5 space-y-0.5">
          {SECTIONS.map((s) => (
            <Link
              key={s.href}
              href={s.href}
              aria-current={active(s.href) ? "page" : undefined}
              className={cn(
                "flex items-center justify-between rounded-lg px-2 py-1.5 text-sm transition-colors",
                active(s.href)
                  ? "bg-background font-medium text-foreground shadow-[0_1px_2px_rgba(16,24,40,0.06)]"
                  : "text-foreground/80 hover:bg-background/70 hover:text-foreground",
              )}
            >
              {s.label}
              {counts[s.href] ? (
                <Badge className="h-5 min-w-5 justify-center rounded-full px-1.5 text-[11px] tabular-nums">
                  {counts[s.href]}
                </Badge>
              ) : null}
            </Link>
          ))}
        </nav>
        {/* Store-wide: off, every chat waits for the team. Only once it's
            somewhere customers can reach it. */}
        {settings && onChannel && (
          <div className="mt-auto border-t border-border py-4 pl-1">
            <label className="flex cursor-pointer items-center justify-between gap-3">
              <span className="text-sm text-foreground">
                {name} is answering
              </span>
              <Switch
                checked={!settings.paused}
                disabled={setPaused.isPending}
                onCheckedChange={(on) =>
                  setPaused.mutate({ settings, paused: !on })
                }
              />
            </label>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              {settings.paused
                ? "Your team answers every chat."
                : "Turn off and your team answers every chat."}
            </p>
          </div>
        )}
      </aside>

      <div className="min-w-0 flex-1 xl:pl-6">
        {/* Phones have no sidebar, so the way back to the settings list is
            a link on the page, as on the other settings pages. */}
        <Link
          href="/settings"
          className="mb-3 inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground md:hidden"
        >
          <ChevronLeft className="size-4" />
          Settings
        </Link>
        <nav className="mb-4 flex gap-5 border-b xl:hidden">
          {SECTIONS.map((s) => (
            <Link
              key={s.href}
              href={s.href}
              aria-current={active(s.href) ? "page" : undefined}
              className={cn(
                "-mb-px border-b-2 pb-2 text-sm transition-colors",
                active(s.href)
                  ? "border-primary font-medium text-foreground"
                  : "border-transparent text-muted-foreground hover:text-foreground",
              )}
            >
              {s.label}
            </Link>
          ))}
        </nav>
        {body}
      </div>
    </div>
  );
}
