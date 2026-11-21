import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { fetchWithSession } from "@/shared/api/auth-session";
import type { AssistantPageContext } from "../panel/page-context";
import type {
  AssistantActionCard,
  AssistantMessage,
  AssistantStreamEvent,
} from "../types/types";
import { assistantChatsKey } from "./use-assistant-chats";

const FALLBACK_ERROR = "Something went wrong answering that. Try again.";

type Turn = {
  role: "user" | "assistant";
  content: string;
  logId?: string | null;
  feedback?: "good" | "bad" | null;
  actions?: AssistantActionCard[];
};

const toMessages = (turns: Turn[]): AssistantMessage[] =>
  turns.map((turn) => ({
    id: crypto.randomUUID(),
    role: turn.role,
    content: turn.content,
    logId: turn.logId ?? null,
    feedback: turn.feedback ?? null,
    ...(turn.actions?.length ? { actions: turn.actions } : {}),
  }));

/**
 * One AI Assistant chat on the page: loads the chat in the address
 * (`chatId`), or starts empty for a new one; streams answers token by
 * token; sends thumbs up or down. A new chat is saved by the backend with
 * its first answer, and `onChatSaved` then puts it in the address.
 */
export function useAssistantChat({
  storeId,
  locationId,
  chatId,
  onChatSaved,
  onChatMissing,
  getPageContext,
}: {
  storeId: string | undefined;
  /** The location the top bar is showing, named in the assistant's context. */
  locationId?: string;
  /** The chat open on the page; none for a new chat. */
  chatId: string | undefined;
  /** A new chat was saved with its first answer. */
  onChatSaved: (chatId: string) => void;
  /** The chat in the address is gone: expired, or not this person's. */
  onChatMissing: () => void;
  /**
   * Where the merchant is as they send (the panel beside a page): the
   * page, the record on screen and any rows they ticked. Read at send.
   */
  getPageContext?: () => AssistantPageContext | undefined;
}) {
  const axios = useAxiosAuth();
  const queryClient = useQueryClient();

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
  // an answer streams in. All the way down, past the padding under the
  // last answer, so it isn't left under the fade at the bottom.
  useEffect(() => {
    if (isLoadingHistory) return;
    const box = bottomRef.current?.closest<HTMLElement>(
      "[data-assistant-scroll]",
    );
    if (box) box.scrollTop = box.scrollHeight;
  }, [messages, isSending, isLoadingHistory]);

  // Which store and chat is on screen ("store:chat", "store:new"). Loaded
  // once each: the store can briefly read as none while the app refreshes
  // its session, and that shouldn't blank the chat or fetch it again.
  const loadedFor = useRef<string | null>(null);
  useEffect(() => {
    // Until the store is known, the chat is still loading, not empty.
    if (!storeId) return;
    const key = `${storeId}:${chatId ?? "new"}`;
    if (key === loadedFor.current) return;
    loadedFor.current = key;

    let cancelled = false;
    let done = false;
    setIsLoadingHistory(Boolean(chatId));
    setMessages([]);
    if (!chatId) return;

    axios
      .get(`/api/admin/assistant/sessions/${chatId}`, { params: { storeId } })
      .then((res) => {
        if (cancelled) return;
        const chat: { turns?: Turn[] } = res.data?.data ?? res.data ?? {};
        setMessages(toMessages(chat.turns ?? []));
      })
      .catch(() => {
        if (!cancelled) onChatMissing();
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
  }, [storeId, chatId]);

  /** Clears the page for a new chat (New chat while already on one). */
  const startNewChat = () => {
    if (storeId) loadedFor.current = `${storeId}:new`;
    setMessages([]);
    setDraft("");
  };

  const sendMessage = async (override?: string) => {
    const text = (override ?? draft).trim();
    if (!text || isSending || isStreaming) return;

    if (!storeId) {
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

    // The chat this turn belongs to. If the person opens another chat
    // while the answer streams, the rest of it stays out of that one.
    const turnFor = loadedFor.current;
    const onScreen = () => loadedFor.current === turnFor;

    setMessages((prev) => [
      ...prev,
      { id: crypto.randomUUID(), role: "user", content: text },
    ]);
    setDraft("");
    setIsSending(true);

    const assistantId = crypto.randomUUID();
    let streamedAny = false;
    let savedChatId: string | null = null;

    const upsertAnswer = (update: (content: string) => string) => {
      if (!onScreen()) return;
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
      if (!onScreen()) return;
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
      const pageContext = getPageContext?.();
      // Not axios (the reply streams), so it renews an expired token itself.
      const res = await fetchWithSession(
        `${process.env.NEXT_PUBLIC_BACKEND_URL}/api/admin/assistant/chat/stream`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({
            storeId,
            message: text,
            ...(locationId ? { locationId } : {}),
            ...(chatId ? { sessionId: chatId } : { newSession: true }),
            ...(pageContext ? { pageContext } : {}),
          }),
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

          if (parsed.logId !== undefined && onScreen()) {
            const cards = parsed.actions?.length ? parsed.actions : undefined;
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantId
                  ? {
                      ...m,
                      logId: parsed.logId,
                      ...(cards ? { actions: cards } : {}),
                    }
                  : m,
              ),
            );
          }

          // A new chat's id, once its first answer is saved.
          if (parsed.sessionId && !chatId) savedChatId = parsed.sessionId;
        }
      }

      if (failure) {
        await reader.cancel().catch(() => undefined);
        fail(failure);
      } else if (!streamedAny) {
        fail("Sorry, I didn't get a response for that.");
      } else if (savedChatId && onScreen()) {
        // Already on screen: opening it in the address loads nothing.
        loadedFor.current = `${storeId}:${savedChatId}`;
        onChatSaved(savedChatId);
      }
    } catch {
      fail(FALLBACK_ERROR);
    } finally {
      setIsSending(false);
      setIsStreaming(false);
      // New chats appear, and the list re-sorts by the latest turn.
      queryClient.invalidateQueries({ queryKey: assistantChatsKey(storeId) });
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
        storeId,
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
    startNewChat,
  };
}
