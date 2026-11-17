import { useEffect, useRef, useState } from "react";
import { useSession } from "next-auth/react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import type { AssistantMessage, AssistantStreamEvent } from "../types/types";

const FALLBACK_ERROR = "Something went wrong answering that. Try again.";

/**
 * The AI Assistant's conversation for the active store: restores what the
 * backend kept (the last 24 hours, per person and store), streams answers
 * token by token, and sends thumbs up or down for a reply.
 */
export function useAssistantChat(activeStoreId: string | undefined) {
  const axios = useAxiosAuth();
  const { data: session } = useSession();

  const [messages, setMessages] = useState<AssistantMessage[]>([]);
  const [draft, setDraft] = useState("");
  // Waiting for the first token of an answer.
  const [isSending, setIsSending] = useState(false);
  // Tokens are arriving.
  const [isStreaming, setIsStreaming] = useState(false);
  const [isLoadingHistory, setIsLoadingHistory] = useState(true);
  const bottomRef = useRef<HTMLDivElement>(null);

  // Keep the latest turn in view: when the conversation first shows
  // (it renders only once loading ends, after the messages arrive, so
  // isLoadingHistory is a dependency too), on each new message, and as
  // an answer streams in.
  // All the way down, past the padding under the last answer, so it
  // isn't left under the fade at the bottom.
  useEffect(() => {
    if (isLoadingHistory) return;
    const box = bottomRef.current?.closest<HTMLElement>(
      "[data-assistant-scroll]",
    );
    if (box) box.scrollTop = box.scrollHeight;
  }, [messages, isSending, isLoadingHistory]);

  // Restore the conversation the backend kept, so a refresh or a trip to
  // another page doesn't lose it. Loaded once per store: the store can
  // briefly read as none while the app refreshes its session, and that
  // shouldn't blank the conversation or fetch it again.
  const loadedFor = useRef<string | null>(null);
  useEffect(() => {
    // Until the store is known, the conversation is still loading, not
    // empty.
    if (!activeStoreId || activeStoreId === loadedFor.current) return;
    loadedFor.current = activeStoreId;

    let cancelled = false;
    let done = false;
    setIsLoadingHistory(true);
    setMessages([]);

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

        setMessages(
          history.map((turn) => ({
            id: crypto.randomUUID(),
            role: turn.role,
            content: turn.content,
            logId: turn.logId ?? null,
            feedback: turn.feedback ?? null,
          })),
        );
      })
      .catch(() => {
        // No history yet, or it expired: start fresh.
      })
      .finally(() => {
        done = true;
        if (!cancelled) setIsLoadingHistory(false);
      });

    return () => {
      cancelled = true;
      // Interrupted before it answered: load again next time.
      if (!done) loadedFor.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeStoreId]);

  const sendMessage = async (override?: string) => {
    const text = (override ?? draft).trim();
    if (!text || isSending || isStreaming) return;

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

    const upsertAnswer = (update: (content: string) => string) => {
      if (!streamedAny) {
        streamedAny = true;
        setIsSending(false);
        setIsStreaming(true);
        setMessages((prev) => [
          ...prev,
          { id: assistantId, role: "assistant", content: update("") },
        ]);
        return;
      }
      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistantId ? { ...m, content: update(m.content) } : m,
        ),
      );
    };

    const fail = (message: string) => {
      setMessages((prev) => [
        ...prev.filter((m) => m.id !== assistantId || m.content),
        {
          id: crypto.randomUUID(),
          role: "assistant",
          content: message,
          isError: true,
        },
      ]);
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
      let failure: string | null = null;

      while (!failure) {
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

          let parsed: AssistantStreamEvent;
          try {
            parsed = JSON.parse(payload) as AssistantStreamEvent;
          } catch {
            // A malformed chunk shouldn't end the answer.
            continue;
          }

          // The backend's own words ("not available right now…") say more
          // than a generic error.
          if (parsed.error) {
            failure = parsed.error;
            break;
          }

          if (parsed.token) {
            const token = parsed.token;
            upsertAnswer((content) => content + token);
          }

          // Record numbers linked after the stream: swap in the final text.
          if (parsed.correctedMessage !== undefined) {
            const corrected = parsed.correctedMessage;
            upsertAnswer(() => corrected);
          }

          if (parsed.logId !== undefined) {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantId ? { ...m, logId: parsed.logId } : m,
              ),
            );
          }
        }
      }

      if (failure) {
        await reader.cancel().catch(() => undefined);
        fail(failure);
      } else if (!streamedAny) {
        fail("Sorry, I didn't get a response for that.");
      }
    } catch {
      fail(FALLBACK_ERROR);
    } finally {
      setIsSending(false);
      setIsStreaming(false);
    }
  };

  const sendFeedback = async (messageId: string, rating: "good" | "bad") => {
    const target = messages.find((m) => m.id === messageId);
    if (!target?.logId) return;

    // Clicking the same rating again takes it back.
    const nextRating = target.feedback === rating ? null : rating;
    const previousRating = target.feedback ?? null;

    setMessages((prev) =>
      prev.map((m) =>
        m.id === messageId ? { ...m, feedback: nextRating } : m,
      ),
    );

    try {
      await axios.post("/api/admin/assistant/feedback", {
        storeId: activeStoreId,
        logId: target.logId,
        rating: nextRating ?? rating,
      });
    } catch {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === messageId ? { ...m, feedback: previousRating } : m,
        ),
      );
    }
  };

  return {
    messages,
    draft,
    setDraft,
    isSending,
    isStreaming,
    isLoadingHistory,
    bottomRef,
    sendMessage,
    sendFeedback,
  };
}
