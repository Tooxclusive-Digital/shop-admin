"use client";

import { formatDistanceToNowStrict } from "date-fns";
import { PiChatsCircle, PiGlobe, PiInstagramLogo } from "react-icons/pi";
import { cn } from "@/lib/utils";
import { FilterChips } from "@/shared/ui/filter-chips";
import type {
  InboxAgent,
  InboxChannel,
  InboxConversation,
  InboxCounts,
  InboxTab,
} from "../types/inbox";

const TABS: Array<{ key: InboxTab; label: string }> = [
  { key: "needs", label: "Needs you" },
  { key: "agent", label: "Temi" },
  { key: "team", label: "Team" },
  { key: "all", label: "All" },
];

// Icons alone, so the filter fits beside the heading.
const CHANNELS = [
  { value: "all" as const, label: "All chats", icon: <PiChatsCircle /> },
  { value: "web" as const, label: "Website", icon: <PiGlobe /> },
  {
    value: "instagram" as const,
    label: "Instagram",
    icon: <PiInstagramLogo />,
  },
];

/** "3m", "2h", "5d": when the chat last moved. */
function ago(iso: string) {
  return formatDistanceToNowStrict(new Date(iso))
    .replace(/ seconds?/, "s")
    .replace(/ minutes?/, "m")
    .replace(/ hours?/, "h")
    .replace(/ days?/, "d")
    .replace(/ months?/, "mo")
    .replace(/ years?/, "y");
}

/** Who a chat is with: the customer, their contact, or a visitor. */
export function chatName(
  c: Pick<
    InboxConversation,
    "name" | "contactPhone" | "contactEmail" | "channel"
  >,
) {
  return (
    c.name ||
    c.contactPhone ||
    c.contactEmail ||
    (c.channel === "instagram" ? "Instagram customer" : "Website visitor")
  );
}

/** Instagram's mark, in its colour, on the chats that come from there. */
export function InstagramMark({ className }: { className?: string }) {
  return (
    <PiInstagramLogo
      role="img"
      aria-label="Instagram"
      className={cn(
        "size-4 shrink-0 text-[var(--channel-instagram)]",
        className,
      )}
    />
  );
}

/**
 * The column of chats: a tinted column from the top bar to the foot of
 * the window, like the AI Assistant's, with a tab for each kind of chat.
 */
export function ChatsList({
  agent,
  counts,
  tab,
  onTab,
  channel,
  onChannel,
  chats,
  loading,
  activeId,
  onSelect,
  className,
}: {
  agent: InboxAgent | null;
  counts: InboxCounts | undefined;
  tab: InboxTab;
  onTab: (tab: InboxTab) => void;
  channel: InboxChannel | undefined;
  onChannel: (channel: InboxChannel | undefined) => void;
  chats: InboxConversation[];
  loading: boolean;
  activeId: string | null;
  onSelect: (id: string) => void;
  className?: string;
}) {
  const agentName = agent?.name ?? "Temi";
  // A store with only its website has nothing to choose between.
  const onInstagram = !!counts?.channels?.includes("instagram");
  return (
    <aside
      aria-label="Chats"
      className={cn(
        "w-full shrink-0 flex-col border-r border-border bg-side-panel pt-[22px] lg:-mb-6 lg:-ml-2 lg:-mt-[22px] lg:w-[22rem]",
        className,
      )}
    >
      <div className="flex h-9 items-center justify-between gap-3 px-5">
        <h2 className="text-[15px] font-semibold tracking-tight text-foreground">
          Chats
        </h2>
        {onInstagram && (
          <FilterChips
            iconOnly
            compact
            value={channel ?? "all"}
            onChange={(v) => onChannel(v === "all" ? undefined : v)}
            chips={CHANNELS}
          />
        )}
      </div>
      <nav className="no-scrollbar mt-2 flex gap-3.5 overflow-x-auto border-b border-border px-5 text-sm">
        {TABS.map((t) => {
          const n = counts?.[t.key];
          const label = t.key === "agent" ? agentName : t.label;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => onTab(t.key)}
              aria-current={tab === t.key ? "page" : undefined}
              className={cn(
                "-mb-px whitespace-nowrap border-b-2 pb-2.5 transition-colors",
                tab === t.key
                  ? "border-primary font-medium text-foreground"
                  : "border-transparent text-muted-foreground hover:text-foreground",
              )}
            >
              {label}
              {n ? ` (${n})` : ""}
            </button>
          );
        })}
      </nav>
      <ul className="no-scrollbar min-h-0 flex-1 overflow-y-auto">
        {chats.length === 0 ? (
          <li className="px-5 py-6 text-[13px] leading-relaxed text-muted-foreground">
            {loading
              ? "Loading…"
              : tab === "needs"
                ? "Nothing waiting for you."
                : channel === "instagram"
                  ? "No chats here yet. They start when customers message your Instagram."
                  : onInstagram && !channel
                    ? "No chats here yet. They start when customers write on your website or message your Instagram."
                    : "No chats here yet. They start when customers write on your website."}
          </li>
        ) : (
          chats.map((c) => {
            const active = c.id === activeId;
            const name = chatName(c);
            const needsYou =
              c.status === "open" &&
              c.handledBy === "team" &&
              c.lastAuthor !== "staff";
            return (
              <li key={c.id}>
                <button
                  type="button"
                  onClick={() => onSelect(c.id)}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex w-full gap-3 border-b border-border px-5 py-3 text-left transition-colors",
                    active
                      ? "bg-background shadow-[inset_3px_0_0_var(--primary)]"
                      : "hover:bg-background/60",
                  )}
                >
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-full border border-border bg-background text-xs font-semibold text-muted-foreground">
                    {name.replace("@", "").charAt(0).toUpperCase()}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center justify-between gap-2">
                      <span className="flex min-w-0 items-center gap-1.5">
                        {c.channel === "instagram" && (
                          <InstagramMark className="size-3.5" />
                        )}
                        <span
                          className={cn(
                            "truncate text-sm",
                            c.unreadCount > 0 ? "font-semibold" : "font-medium",
                          )}
                        >
                          {name}
                        </span>
                      </span>
                      <span className="shrink-0 text-xs text-muted-foreground">
                        {ago(c.lastMessageAt)}
                      </span>
                    </span>
                    <span className="block truncate text-[13px] text-muted-foreground">
                      {c.lastAuthor === "agent"
                        ? `${agentName}: `
                        : c.lastAuthor === "staff"
                          ? "You: "
                          : ""}
                      {c.lastBody ?? ""}
                    </span>
                    <span
                      className={cn(
                        "mt-0.5 flex items-center gap-1.5 text-xs",
                        needsYou
                          ? "text-amber-700 dark:text-amber-400"
                          : "text-muted-foreground",
                      )}
                    >
                      {c.status === "closed"
                        ? "Closed"
                        : needsYou
                          ? `Needs you${c.handoverReason ? ` · ${c.handoverReason}` : ""}`
                          : c.handledBy === "agent"
                            ? `${agentName} is answering`
                            : "With the team"}
                      {c.unreadCount > 0 && (
                        <span className="ml-auto rounded-full bg-primary px-1.5 text-[11px] font-semibold leading-5 text-primary-foreground">
                          {c.unreadCount}
                        </span>
                      )}
                    </span>
                  </span>
                </button>
              </li>
            );
          })
        )}
      </ul>
    </aside>
  );
}
