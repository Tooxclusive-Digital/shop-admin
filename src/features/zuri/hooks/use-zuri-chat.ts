import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import type { ZuriMessage, ZuriStreamEvent } from "../types/types";
import { resolvePageContext } from "../lib/page-context";

const INITIAL_MESSAGES: ZuriMessage[] = [
  {
    id: "welcome",
    role: "assistant",
    content:
      "Hi, I'm Zuri. Ask me anything about your store — orders, inventory, bundles, or how a feature works.",
  },
];

export function useZuriChat(open: boolean, activeStoreId: string | undefined) {
  const axios = useAxiosAuth();
  const { data: session } = useSession();
  // Read live rather than captured at mount: the panel stays open while the
  // merchant navigates, so the page they are asking about is whichever one
  // they are on when they hit send, not the one they opened Zuri from.
  const pathname = usePathname();

  const [messages, setMessages] = useState<ZuriMessage[]>(INITIAL_MESSAGES);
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
  // Note: restored turns have no logId (history only stores role/content),
  // so they won't render feedback buttons — only live-session replies can
  // be rated.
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
        const history: {
          role: "user" | "assistant";
          content: string;
          logId?: string | null;
          feedback?: "good" | "bad" | null;
        }[] = res.data?.data ?? res.data ?? [];

        if (history.length > 0) {
          setMessages(
            history.map((turn) => ({
              id: crypto.randomUUID(),
              role: turn.role,
              content: turn.content,
              logId: turn.logId ?? null,
              feedback: turn.feedback ?? null, // NEW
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

  const sendMessage = async (override?: string) => {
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
          body: JSON.stringify({
            storeId: activeStoreId,
            message: text,
            pageContext: resolvePageContext(pathname),
          }),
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
          const line = event.split("\n").find((l) => l.startsWith("data:"));
          if (!line) continue;

          const payload = line.slice("data:".length).trim();
          if (payload === "[DONE]") continue;

          try {
            const parsed = JSON.parse(payload) as ZuriStreamEvent;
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

            if (parsed.logId !== undefined) {
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantId ? { ...m, logId: parsed.logId } : m,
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

  const sendFeedback = async (messageId: string, rating: "good" | "bad") => {
    const target = messages.find((m) => m.id === messageId);
    if (!target?.logId) return;

    // Toggle off if clicking the same rating again.
    const nextRating = target.feedback === rating ? null : rating;
    const previousRating = target.feedback ?? null;

    setMessages((prev) =>
      prev.map((m) => {
        if (m.id === messageId) {
          return { ...m, feedback: nextRating };
        }
        return m;
      }),
    );

    try {
      await axios.post("/api/admin/assistant/feedback", {
        storeId: activeStoreId, // NEW — needed to patch the right Redis key
        logId: target.logId,
        rating: nextRating ?? rating,
      });
    } catch {
      // Revert on failure.
      setMessages((prev) =>
        prev.map((m) =>
          m.id === messageId ? { ...m, feedback: previousRating } : m,
        ),
      );
    }
  };

  const handleKeyDown = (
    e: React.KeyboardEvent<HTMLTextAreaElement>,
    onEnter: () => void,
  ) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      onEnter();
    }
  };

  return {
    messages,
    draft,
    setDraft,
    isSending,
    isLoadingHistory,
    bottomRef,
    sendMessage,
    sendFeedback,
    handleKeyDown,
  };
}
