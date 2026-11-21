"use client";

import { useEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { History, Maximize2, X } from "lucide-react";
import { PiNotePencil } from "react-icons/pi";
import { cn } from "@/lib/utils";
import { greeting } from "@/shared/lib/greeting";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { useAuthPermissions } from "@/lib/auth/use-permissions";
import { useBookingsEnabled } from "@/features/subscription/hooks/use-plan-feature";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/shared/ui/tooltip";
import { useAssistantChat } from "../hooks/use-assistant-chat";
import { useAssistantChats } from "../hooks/use-assistant-chats";
import { useAssistantMarkdownComponents } from "../hooks/use-assistant-markdown-components";
import { AssistantMark } from "../ui/assistant-mark";
import {
  AssistantComposer,
  type AssistantComposerHandle,
} from "../ui/assistant-composer";
import { MessageRow } from "../ui/assistant-message";
import { useAssistantPanel } from "./assistant-panel-provider";
import { pageContextFor, selectionLabel, suggestionsFor } from "./page-context";

/**
 * The AI Assistant beside the page (phase 1 of workspace/docs/
 * assistant-actions/plan.md): one chat that stays open as the merchant
 * moves around, told which page they're on and which rows they ticked.
 * The page makes room for it and the sidebar narrows to its icons; on a
 * phone it fills the screen under the top bar.
 */
export function AssistantPanel() {
  const panel = useAssistantPanel();
  const router = useRouter();
  const pathname = usePathname();
  const { data: session } = useSession();
  const { activeStoreId, currentLocation } = useStoreScope();
  const { permissions } = useAuthPermissions();
  const { bookingsEnabled } = useBookingsEnabled();
  const composerRef = useRef<AssistantComposerHandle>(null);

  const page = pageContextFor(pathname);
  const {
    messages,
    draft,
    setDraft,
    isSending,
    isStreaming,
    isLoadingHistory,
    bottomRef,
    sendMessage,
    sendFeedback,
    startNewChat,
  } = useAssistantChat({
    storeId: activeStoreId ?? undefined,
    locationId: currentLocation?.id,
    chatId: panel?.chatId,
    onChatSaved: (id) => panel?.setChatId(id),
    onChatMissing: () => panel?.setChatId(undefined),
    // Read at send: the page and the rows attached right then.
    getPageContext: () => {
      if (!page) return undefined;
      return panel?.selection ? { ...page, selection: panel.selection } : page;
    },
  });
  const { data: chats = [] } = useAssistantChats(
    panel?.open ? (activeStoreId ?? undefined) : undefined,
  );
  const markdownComponents = useAssistantMarkdownComponents((href) =>
    router.push(href),
  );

  // A question asked from elsewhere (a suggestion, a table's Ask AI).
  const open = panel?.open ?? false;
  useEffect(() => {
    if (!open || isLoadingHistory || !activeStoreId) return;
    const question = panel?.takePendingQuestion();
    if (question) sendMessage(question);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, isLoadingHistory, activeStoreId, panel?.pendingQuestion]);

  // Opening it puts the cursor in the box.
  useEffect(() => {
    if (open) requestAnimationFrame(() => composerRef.current?.focus());
  }, [open, panel?.selection]);

  if (!panel?.open) return null;

  const busy = isSending || isStreaming;
  const isEmpty = !isLoadingHistory && messages.length === 0;
  const suggestions = suggestionsFor(page?.page, { bookingsEnabled }).filter(
    (s) => !s.permission || permissions.includes(s.permission),
  );

  const newChat = () => {
    panel.setChatId(undefined);
    startNewChat();
    panel.clearSelection();
    requestAnimationFrame(() => composerRef.current?.focus());
  };

  const send = () => {
    sendMessage();
  };

  const iconButton =
    "flex size-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-foreground/[0.06] hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

  // Nearly the page's white, a touch of the side-panel colour, with the
  // border as the line between them (Tyler, 2026-11-21: the full
  // side-panel colour was too dark and too separate).
  return (
    <aside
      aria-label="AI Assistant"
      className={cn(
        // On a phone it covers the tab bar too (z-[60]), so the box isn't
        // hidden under it; from md it sits beside the page.
        "fixed bottom-0 right-0 top-12 z-[60] flex w-full flex-col border-l border-border bg-[color-mix(in_srgb,var(--side-panel)_40%,var(--card))] md:z-[45]",
        "md:w-[400px]",
        "animate-in slide-in-from-right-4 fade-in duration-200",
      )}
    >
      <div className="flex shrink-0 items-center justify-between py-3 pl-4 pr-2.5">
        <div className="flex items-center gap-2 text-[15px] font-semibold text-foreground">
          <AssistantMark size={18} />
          AI Assistant
        </div>
        <div className="flex items-center gap-0.5">
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                aria-label="New chat"
                onClick={newChat}
                className={iconButton}
              >
                <PiNotePencil className="size-[18px]" />
              </button>
            </TooltipTrigger>
            <TooltipContent>New chat</TooltipContent>
          </Tooltip>

          <DropdownMenu>
            <Tooltip>
              <TooltipTrigger asChild>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    aria-label="Your chats"
                    className={iconButton}
                  >
                    <History className="size-[17px]" />
                  </button>
                </DropdownMenuTrigger>
              </TooltipTrigger>
              <TooltipContent>Your chats</TooltipContent>
            </Tooltip>
            <DropdownMenuContent
              align="end"
              className="max-h-80 w-64 overflow-y-auto"
            >
              {chats.length === 0 ? (
                <p className="px-2 py-3 text-sm text-muted-foreground">
                  No chats yet.
                </p>
              ) : (
                chats.slice(0, 20).map((chat, i) => (
                  <div key={chat.id}>
                    {(i === 0 || chats[i - 1].group !== chat.group) && (
                      <DropdownMenuLabel className="text-xs font-medium text-muted-foreground">
                        {chat.group}
                      </DropdownMenuLabel>
                    )}
                    <DropdownMenuItem
                      onSelect={() => panel.setChatId(chat.id)}
                      className={cn(
                        "truncate",
                        chat.id === panel.chatId && "font-semibold",
                      )}
                    >
                      <span className="truncate">{chat.title}</span>
                    </DropdownMenuItem>
                  </div>
                ))
              )}
            </DropdownMenuContent>
          </DropdownMenu>

          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                aria-label="Open the full page"
                onClick={() => {
                  panel.closePanel();
                  router.push(
                    panel.chatId
                      ? `/assistant?chat=${panel.chatId}`
                      : "/assistant",
                  );
                }}
                className={iconButton}
              >
                <Maximize2 className="size-4" />
              </button>
            </TooltipTrigger>
            <TooltipContent>Open the full page</TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                aria-label="Close"
                onClick={panel.closePanel}
                className={iconButton}
              >
                <X className="size-[18px]" />
              </button>
            </TooltipTrigger>
            <TooltipContent>Close (⌘J)</TooltipContent>
          </Tooltip>
        </div>
      </div>

      <div
        data-assistant-scroll
        className="no-scrollbar relative min-h-0 flex-1 overflow-y-auto px-4"
      >
        {isLoadingHistory ? null : isEmpty ? (
          <div className="flex flex-col gap-4 pt-8">
            <div>
              <p className="text-lg font-semibold text-foreground">
                {greeting(session?.user?.firstName)}
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                {panel.selection
                  ? `Ask about the ${selectionLabel(panel.selection).replace(/ selected$/, "")} you selected.`
                  : "Ask about this page, or anything in your store."}
              </p>
            </div>
            {!panel.selection && suggestions.length > 0 && (
              <div className="flex flex-col gap-2">
                {suggestions.map((s) => (
                  <button
                    key={s.question}
                    type="button"
                    onClick={() => sendMessage(s.question)}
                    className="rounded-xl border border-border bg-card px-3.5 py-2.5 text-left text-sm text-foreground transition-colors hover:border-primary/40"
                  >
                    {s.question}
                  </button>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="flex flex-col pb-6 pt-2">
            {messages.map((message, index) => (
              <MessageRow
                key={message.id}
                message={message}
                compact
                live={isStreaming && index === messages.length - 1}
                markdownComponents={markdownComponents}
                onFeedback={sendFeedback}
                className={
                  index === 0
                    ? undefined
                    : message.role === "assistant"
                      ? "mt-3"
                      : "mt-6"
                }
              />
            ))}
            {isSending && (
              <div className="mt-3 flex items-center gap-3">
                <AssistantMark size={22} thinking />
                <span className="assistant-shimmer text-sm">Thinking</span>
              </div>
            )}
            <div ref={bottomRef} />
          </div>
        )}
      </div>

      <div className="shrink-0 px-3 pb-3 pt-2">
        {panel.selection && (
          <div className="mb-2 flex items-center gap-1.5">
            <span className="inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-2 py-1 text-xs text-foreground">
              {selectionLabel(panel.selection)}
              <button
                type="button"
                aria-label="Remove the selected rows"
                onClick={panel.clearSelection}
                className="text-muted-foreground hover:text-foreground"
              >
                <X className="size-3" />
              </button>
            </span>
          </div>
        )}
        <AssistantComposer
          ref={composerRef}
          value={draft}
          onChange={setDraft}
          onSubmit={send}
          busy={busy}
          placeholder={
            panel.selection
              ? `Ask about these ${panel.selection.kind}…`
              : "Ask your AI Assistant…"
          }
        />
        <p className="mt-2 text-center text-[11px] text-muted-foreground/80">
          Reads your store&apos;s data and can be wrong. Check figures that
          matter.
        </p>
      </div>
    </aside>
  );
}

/**
 * Ask ⌘J in the top bar: opens and closes the panel. Not on pages with
 * the assistant built in (its own page, the till, Temi, Chats).
 */
export function AssistantAskButton() {
  const panel = useAssistantPanel();
  if (!panel?.available) return null;
  return (
    <button
      type="button"
      onClick={panel.togglePanel}
      aria-pressed={panel.open}
      aria-label="Ask your AI Assistant"
      className={cn(
        // Not on a phone, where the bar is full: there it opens from More.
        "mr-1 hidden h-8 items-center gap-2 rounded-lg border border-border bg-card px-2.5 text-sm font-medium text-foreground transition-colors hover:bg-muted sm:flex",
        panel.open && "bg-muted",
      )}
    >
      <AssistantMark size={16} />
      <span className="hidden sm:inline">Ask</span>
      <kbd className="pointer-events-none hidden rounded border bg-popover px-1.5 py-0.5 font-sans text-[11px] font-medium text-muted-foreground lg:inline">
        ⌘J
      </kbd>
    </button>
  );
}
