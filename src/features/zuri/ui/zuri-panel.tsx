"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { Send, ThumbsUp, ThumbsDown, Sparkles } from "lucide-react";
import ReactMarkdown from "react-markdown";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/shared/ui/sheet";
import { ScrollArea } from "@/shared/ui/scroll-area";
import { Button } from "@/shared/ui/button";
import { Textarea } from "@/shared/ui/textarea";
import { cn } from "@/lib/utils";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { useAuthPermissions } from "@/lib/auth/use-permissions";
import { useZuriChat } from "../hooks/use-zuri-chat";
import { useZuriMarkdownComponents } from "../hooks/use-zuri-markdown-components";
import {
  useDismissNudge,
  useGetNudges,
} from "@/features/nudges/hooks/use-nudges";
import { NudgeCard } from "@/features/nudges/ui/nudge-card";
import { useZuriPanel } from "../context/zuri-panel-provider";

// What Zuri can read depends on the role, so only offer what it can answer.
const SUGGESTED_PROMPTS: { text: string; permission?: string }[] = [
  { text: "How many orders came in this week?", permission: "analytics.read" },
  { text: "Which products are low on stock?", permission: "inventory.read" },
  { text: "What plan am I on?", permission: "subscription.read" },
  { text: "How do I create a manual order?" },
];

export function ZuriPanel() {
  const { activeStoreId } = useStoreScope();
  const router = useRouter();
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const { permissions } = useAuthPermissions();
  const prompts = SUGGESTED_PROMPTS.filter(
    (prompt) => !prompt.permission || permissions.includes(prompt.permission),
  )
    .slice(0, 3)
    .map((prompt) => prompt.text);

  const { data: nudges = [] } = useGetNudges(session, axios, activeStoreId);
  const dismissNudge = useDismissNudge(session, axios);
  const {
    open,
    setOpen: onOpenChange,
    pendingMessage,
    clearPendingMessage,
  } = useZuriPanel();

  const {
    messages,
    draft,
    setDraft,
    isSending,
    isLoadingHistory,
    bottomRef,
    sendMessage,
    sendFeedback,
    handleKeyDown,
  } = useZuriChat(open, activeStoreId as string | undefined);

  // A question typed into the Overview page's quick-ask input opens this
  // panel with a message already queued — send it once history has
  // finished restoring, so it doesn't land in the middle of (or get
  // wiped by) that restore.
  const sentPendingRef = useRef(false);
  useEffect(() => {
    if (!open) {
      sentPendingRef.current = false;
      return;
    }
    if (!pendingMessage || isLoadingHistory || sentPendingRef.current) return;

    sentPendingRef.current = true;
    sendMessage(pendingMessage);
    clearPendingMessage();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, pendingMessage, isLoadingHistory]);

  const markdownComponents = useZuriMarkdownComponents((href) => {
    onOpenChange(false);
    router.push(href);
  });

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="flex flex-col w-full h-full gap-0 p-0 sm:max-w-md"
      >
        <SheetHeader className="p-4 border-b shrink-0">
          <SheetTitle className="flex items-center gap-2 text-base">
            <Sparkles className="h-5 w-5 text-primary" />
            Zuri
          </SheetTitle>
          <p className="text-xs text-muted-foreground">Your store assistant</p>
        </SheetHeader>

        {nudges.length > 0 && (
          <div className="flex flex-col gap-2 p-4 border-b shrink-0 bg-muted/30">
            <p className="text-xs font-medium text-muted-foreground">
              Things Zuri noticed
            </p>
            {nudges.map((nudge, i) => (
              <NudgeCard
                key={nudge.id}
                nudge={nudge}
                onDismiss={(id) => dismissNudge.mutate(id)}
                delayMs={i * 60}
                compact
              />
            ))}
          </div>
        )}

        <ScrollArea className="flex-1 min-h-0 px-4">
          <div className="flex flex-col gap-4 py-4">
            {messages.map((message) => {
              return (
                <div
                  key={message.id}
                  className={cn(
                    "flex flex-col",
                    message.role === "user" ? "items-end" : "items-start",
                  )}
                >
                  <div
                    className={cn(
                      "rounded-lg px-3 py-2 text-sm",
                      message.role === "user"
                        ? "max-w-[85%] bg-primary text-primary-foreground"
                        : "w-full max-w-full bg-muted text-foreground",
                    )}
                  >
                    {message.role === "assistant" ? (
                      <ReactMarkdown components={markdownComponents}>
                        {message.content}
                      </ReactMarkdown>
                    ) : (
                      message.content
                    )}
                  </div>

                  {message.role === "assistant" && message.logId && (
                    <div className="flex items-center gap-1 pl-1 mt-1">
                      <button
                        type="button"
                        aria-label="Good response"
                        onClick={() => sendFeedback(message.id, "good")}
                        className={cn(
                          "rounded p-1 text-muted-foreground transition hover:bg-muted",
                          message.feedback === "good" && "text-primary",
                        )}
                      >
                        <ThumbsUp className="size-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label="Bad response"
                        onClick={() => sendFeedback(message.id, "bad")}
                        className={cn(
                          "rounded p-1 text-muted-foreground transition hover:bg-muted",
                          message.feedback === "bad" && "text-destructive",
                        )}
                      >
                        <ThumbsDown className="size-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              );
            })}

            {isLoadingHistory && (
              <p className="text-xs text-center text-muted-foreground">
                Loading conversation…
              </p>
            )}

            {isSending && (
              <div className="flex justify-start">
                <div className="flex items-center gap-1.5 rounded-lg bg-muted px-4 py-3">
                  <span className="rounded-full animate-ball-1 size-2 bg-muted-foreground/60" />
                  <span className="rounded-full animate-ball-2 size-2 bg-muted-foreground/60" />
                  <span className="rounded-full animate-ball-3 size-2 bg-muted-foreground/60" />
                </div>
              </div>
            )}

            {!isLoadingHistory && messages.length === 1 && (
              <div className="flex flex-col gap-2 pt-2">
                <p className="text-xs font-medium text-muted-foreground">
                  Try asking
                </p>
                {prompts.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => sendMessage(prompt)}
                    className="px-3 py-2 text-sm text-left transition border rounded-md text-muted-foreground hover:border-primary hover:text-foreground"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            )}

            <div ref={bottomRef} />
          </div>
        </ScrollArea>

        <div className="flex items-end gap-2 p-4 border-t shrink-0">
          <Textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => handleKeyDown(e, () => sendMessage())}
            placeholder="Ask Zuri a question..."
            rows={1}
            className="resize-none max-h-32 min-h-10"
            disabled={isSending}
          />
          <Button
            type="button"
            size="icon"
            aria-label="Send"
            disabled={!draft.trim() || isSending}
            onClick={() => sendMessage()}
          >
            <Send className="size-4" />
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
