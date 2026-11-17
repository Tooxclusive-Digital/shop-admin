"use client";

import { PiNotePencil } from "react-icons/pi";
import { cn } from "@/lib/utils";
import { AssistantChatsToggle } from "./assistant-chats-toggle";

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
  /** Hides the column (the button beside the title). */
  onHide?: () => void;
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
      // A tinted column from the top bar to the foot of the window, so
      // it reads apart from the main sidebar and the conversation
      // (Tyler, 2026-11-17). The negative margins undo the page's
      // padding (22px above, 24px below, 8px left of the page's -12px).
      className={cn(
        "w-56 shrink-0 flex-col border-r border-border bg-side-panel px-3 pt-[22px] lg:-mb-6 lg:-ml-2 lg:-mt-[22px]",
        className,
      )}
    >
      <div className="flex h-9 items-center justify-between gap-2 pl-2">
        <h2 className="text-[15px] font-semibold tracking-tight text-foreground">
          AI Assistant
        </h2>
        {onHide && <AssistantChatsToggle open onToggle={onHide} />}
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
                            ? "bg-background font-medium text-foreground shadow-[0_1px_2px_rgba(16,24,40,0.06)]"
                            : "text-foreground/80 hover:bg-background/70 hover:text-foreground",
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
