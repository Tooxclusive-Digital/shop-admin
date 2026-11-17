"use client";

import { PiNotePencil, PiSidebarSimple } from "react-icons/pi";
import { cn } from "@/lib/utils";

export type AssistantChat = {
  id: string;
  title: string;
  /** "Today", "Yesterday", "Previous 7 days"… */
  group: string;
};

/**
 * The column of chats beside the conversation: New chat at the top, then
 * this person's chats in the store by when they last had a turn. Titled by
 * their first question; kept 90 days; no rename or delete (Tyler,
 * 2026-11-17).
 */
export function AssistantChatsPanel({
  chats,
  activeId,
  onNewChat,
  onSelect,
  onHide,
  className,
}: {
  chats: AssistantChat[];
  activeId?: string;
  /** Leave out to show New chat switched off. */
  onNewChat?: () => void;
  onSelect?: (id: string) => void;
  onHide: () => void;
  className?: string;
}) {
  const groups = chats.reduce<{ label: string; chats: AssistantChat[] }[]>(
    (acc, chat) => {
      const group = acc.find((g) => g.label === chat.group);
      if (group) group.chats.push(chat);
      else acc.push({ label: chat.group, chats: [chat] });
      return acc;
    },
    [],
  );

  return (
    <aside
      aria-label="Chats"
      className={cn(
        "w-52 shrink-0 flex-col border-r border-border pr-3",
        className,
      )}
    >
      <div className="flex h-9 items-center justify-between pl-2">
        <h2 className="text-[15px] font-semibold tracking-tight text-foreground">
          AI Assistant
        </h2>
        <button
          type="button"
          aria-label="Hide chats"
          onClick={onHide}
          className="flex size-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          <PiSidebarSimple className="size-[18px]" />
        </button>
      </div>

      <button
        type="button"
        onClick={onNewChat}
        disabled={!onNewChat}
        className="mt-3 flex items-center gap-2.5 rounded-xl border border-border bg-card px-3 py-2.5 text-sm font-medium text-foreground transition-colors hover:border-primary/40 disabled:cursor-not-allowed disabled:opacity-55 disabled:hover:border-border"
      >
        <PiNotePencil className="size-[18px] text-muted-foreground" />
        New chat
      </button>

      <nav className="no-scrollbar mt-6 min-h-0 flex-1 space-y-6 overflow-y-auto pb-4">
        {groups.length === 0 ? (
          <p className="px-2 text-[13px] leading-relaxed text-muted-foreground">
            Your chats will show here.
          </p>
        ) : (
          groups.map((group) => (
            <section key={group.label}>
              <h3 className="px-2 pb-1.5 text-xs font-medium text-muted-foreground">
                {group.label}
              </h3>
              <ul className="space-y-0.5">
                {group.chats.map((chat) => {
                  const active = chat.id === activeId;
                  return (
                    <li key={chat.id}>
                      <button
                        type="button"
                        onClick={() => onSelect?.(chat.id)}
                        aria-current={active ? "page" : undefined}
                        className={cn(
                          "w-full truncate rounded-lg px-2 py-1.5 text-left text-sm transition-colors",
                          active
                            ? "bg-muted font-medium text-foreground"
                            : "text-foreground/80 hover:bg-muted/60 hover:text-foreground",
                        )}
                      >
                        {chat.title}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))
        )}
      </nav>
    </aside>
  );
}
