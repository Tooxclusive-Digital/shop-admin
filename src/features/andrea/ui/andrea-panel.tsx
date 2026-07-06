"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { Sparkles, Send, ArrowRight } from "lucide-react";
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

function useMarkdownComponents(onNavigate: (href: string) => void) {
  return {
    p: ({ children }: { children?: React.ReactNode }) => (
      <p className="mb-2 last:mb-0">{children}</p>
    ),
    ul: ({ children }: { children?: React.ReactNode }) => (
      <ul className="mb-2 list-disc space-y-1 pl-4 last:mb-0">{children}</ul>
    ),
    ol: ({ children }: { children?: React.ReactNode }) => (
      <ol className="mb-2 list-decimal space-y-1 pl-4 last:mb-0">
        {children}
      </ol>
    ),
    li: ({ children }: { children?: React.ReactNode }) => (
      <li className="pl-1">{children}</li>
    ),
    strong: ({ children }: { children?: React.ReactNode }) => (
      <strong className="font-semibold">{children}</strong>
    ),
    a: ({ children, href }: { children?: React.ReactNode; href?: string }) => {
      if (href?.startsWith("/")) {
        return (
          <button
            type="button"
            onClick={() => onNavigate(href)}
            className="mt-1 mb-1 inline-flex items-center gap-1.5 rounded-md border border-primary/30 bg-primary/5 px-2.5 py-1.5 text-xs font-medium text-primary transition hover:bg-primary/10"
          >
            {children}
            <ArrowRight className="size-3" />
          </button>
        );
      }

      return (
        <a
          href={href}
          target="_blank"
          rel="noreferrer"
          className="underline underline-offset-2"
        >
          {children}
        </a>
      );
    },
  };
}

type AndreaMessage = {
  id: string;
  role: "assistant" | "user";
  content: string;
};

const INITIAL_MESSAGES: AndreaMessage[] = [
  {
    id: "welcome",
    role: "assistant",
    content:
      "Hi, I'm Andrea. Ask me anything about your store — orders, inventory, bundles, or how a feature works.",
  },
];

const SUGGESTED_PROMPTS = [
  "How many orders came in this week?",
  "Which products are low on stock?",
  "What plan am I on?",
];

interface AndreaPanelProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function AndreaPanel({ open, onOpenChange }: AndreaPanelProps) {
  const axios = useAxiosAuth();
  const { data: session } = useSession();
  const { activeStoreId } = useStoreScope();
  const router = useRouter();

  const markdownComponents = useMarkdownComponents((href) => {
    onOpenChange(false);
    router.push(href);
  });

  const [messages, setMessages] = useState<AndreaMessage[]>(INITIAL_MESSAGES);
  const [draft, setDraft] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  // Force-scroll to the latest message whenever the conversation grows
  // (new message or a "Thinking…" placeholder appearing), and again when
  // the sheet is opened so it resumes at the end of the conversation.
  useEffect(() => {
    if (!open) return;
    bottomRef.current?.scrollIntoView({ block: "end" });
  }, [open, messages, isSending]);

  // Restore the last 24h of conversation (stored server-side in Redis)
  // whenever the panel is opened, so a page refresh doesn't lose context.
  useEffect(() => {
    if (!open || !activeStoreId) return;

    let cancelled = false;
    setIsLoadingHistory(true);

    axios
      .get("/api/admin/assistant/history", {
        params: { storeId: activeStoreId },
      })
      .then((res) => {
        if (cancelled) return;
        const history: { role: "user" | "assistant"; content: string }[] =
          res.data?.data ?? res.data ?? [];

        if (history.length > 0) {
          setMessages(
            history.map((turn) => ({
              id: crypto.randomUUID(),
              role: turn.role,
              content: turn.content,
            })),
          );
        }
      })
      .catch(() => {
        // No history yet, or it expired/failed to load — start fresh.
      })
      .finally(() => {
        if (!cancelled) setIsLoadingHistory(false);
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, activeStoreId]);

  const handleSend = async (override?: string) => {
    const text = (override ?? draft).trim();
    if (!text || isSending) return;

    if (!activeStoreId) {
      setMessages((prev) => [
        ...prev,
        { id: crypto.randomUUID(), role: "user", content: text },
        {
          id: crypto.randomUUID(),
          role: "assistant",
          content: "Select a store first, then ask me again.",
        },
      ]);
      setDraft("");
      return;
    }

    setMessages((prev) => [
      ...prev,
      { id: crypto.randomUUID(), role: "user", content: text },
    ]);
    setDraft("");
    setIsSending(true);

    const assistantId = crypto.randomUUID();
    let streamedAny = false;

    const appendToken = (token: string) => {
      if (!streamedAny) {
        streamedAny = true;
        setIsSending(false);
        setMessages((prev) => [
          ...prev,
          { id: assistantId, role: "assistant", content: token },
        ]);
        return;
      }
      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistantId ? { ...m, content: m.content + token } : m,
        ),
      );
    };

    try {
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_BACKEND_URL}/api/admin/assistant/chat/stream`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${session?.backendTokens?.accessToken}`,
          },
          credentials: "include",
          body: JSON.stringify({ storeId: activeStoreId, message: text }),
        },
      );

      if (!res.ok || !res.body) {
        throw new Error(`Stream request failed with status ${res.status}`);
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split("\n\n");
        buffer = events.pop() ?? "";

        for (const event of events) {
          const line = event
            .split("\n")
            .find((l) => l.startsWith("data:"));
          if (!line) continue;

          const payload = line.slice("data:".length).trim();
          if (payload === "[DONE]") continue;

          try {
            const parsed = JSON.parse(payload) as {
              token?: string;
              correctedMessage?: string;
              error?: string;
            };
            if (parsed.error) throw new Error(parsed.error);
            if (parsed.token) appendToken(parsed.token);
            if (parsed.correctedMessage !== undefined) {
              streamedAny = true;
              setIsSending(false);
              const corrected = parsed.correctedMessage;
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantId ? { ...m, content: corrected } : m,
                ),
              );
            }
          } catch {
            // Ignore malformed SSE chunks rather than breaking the stream.
          }
        }
      }

      if (!streamedAny) {
        setMessages((prev) => [
          ...prev,
          {
            id: assistantId,
            role: "assistant",
            content: "Sorry, I didn't get a response for that.",
          },
        ]);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          role: "assistant",
          content: "Something went wrong answering that — try again.",
        },
      ]);
    } finally {
      setIsSending(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="flex h-full w-full flex-col gap-0 p-0 sm:max-w-md"
      >
        <SheetHeader className="shrink-0 border-b p-4">
          <SheetTitle className="flex items-center gap-2 text-base">
            <Sparkles className="size-4 text-primary" />
            Andrea
          </SheetTitle>
          <p className="text-xs text-muted-foreground">
            Your store assistant
          </p>
        </SheetHeader>

        <ScrollArea className="min-h-0 flex-1 px-4">
          <div className="flex flex-col gap-4 py-4">
            {messages.map((message) => (
              <div
                key={message.id}
                className={cn(
                  "flex",
                  message.role === "user" ? "justify-end" : "justify-start",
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
              </div>
            ))}

            {isLoadingHistory && (
              <p className="text-center text-xs text-muted-foreground">
                Loading conversation…
              </p>
            )}

            {isSending && (
              <div className="flex justify-start">
                <div className="flex items-center gap-1.5 rounded-lg bg-muted px-4 py-3">
                  <span className="animate-ball-1 size-2 rounded-full bg-muted-foreground/60" />
                  <span className="animate-ball-2 size-2 rounded-full bg-muted-foreground/60" />
                  <span className="animate-ball-3 size-2 rounded-full bg-muted-foreground/60" />
                </div>
              </div>
            )}

            {!isLoadingHistory && messages.length === 1 && (
              <div className="flex flex-col gap-2 pt-2">
                <p className="text-xs font-medium text-muted-foreground">
                  Try asking
                </p>
                {SUGGESTED_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => handleSend(prompt)}
                    className="rounded-md border px-3 py-2 text-left text-sm text-muted-foreground transition hover:border-primary hover:text-foreground"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            )}

            <div ref={bottomRef} />
          </div>
        </ScrollArea>

        <div className="flex shrink-0 items-end gap-2 border-t p-4">
          <Textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask Andrea a question..."
            rows={1}
            className="max-h-32 min-h-10 resize-none"
            disabled={isSending}
          />
          <Button
            type="button"
            size="icon"
            aria-label="Send"
            disabled={!draft.trim() || isSending}
            onClick={() => handleSend()}
          >
            <Send className="size-4" />
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
