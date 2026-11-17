import { useCallback, useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { extractErrorMessage } from "@/shared/utils/error-handler";
import type { TryMessage, TryTurn } from "../types/agent";

/** Who the merchant is playing: a guest, or one of their customers. */
export type PlayedCustomer = { id: string; name: string } | null;

const newId = () => crypto.randomUUID();

/**
 * "Try [name]": the merchant chats with their agent as a customer would.
 * Each chat has its own id and plays one customer; changing who is played
 * starts a new chat (the backend refuses to mix two people's orders).
 * Nothing is kept between visits: Try is for testing, and the turns are
 * logged on the backend for ratings and training.
 */
export function useAgentTry(storeId: string | undefined) {
  const axios = useAxiosAuth();
  const queryClient = useQueryClient();
  const [conversationId, setConversationId] = useState(newId);
  const [customer, setCustomer] = useState<PlayedCustomer>(null);
  const [messages, setMessages] = useState<TryMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, sending]);

  const newChat = useCallback(() => {
    setConversationId(newId());
    setMessages([]);
    setDraft("");
  }, []);

  const play = useCallback(
    (next: PlayedCustomer) => {
      setCustomer(next);
      newChat();
    },
    [newChat],
  );

  // A turn or a rating can add to Train's questions and the Overview.
  const refreshLists = useCallback(() => {
    void queryClient.invalidateQueries({
      queryKey: ["agent-questions", storeId],
    });
    void queryClient.invalidateQueries({
      queryKey: ["agent-overview", storeId],
    });
  }, [queryClient, storeId]);

  // Another store is another agent: start again.
  useEffect(() => {
    newChat();
  }, [storeId, newChat]);

  const send = useCallback(
    async (text?: string) => {
      const message = (text ?? draft).trim();
      if (!message || sending || !storeId) return;
      setDraft("");
      setMessages((m) => [
        ...m,
        { id: newId(), role: "customer", content: message },
      ]);
      setSending(true);
      try {
        const res = await axios.post("/api/admin/agent/try", {
          storeId,
          conversationId,
          message,
          ...(customer ? { customerId: customer.id } : {}),
        });
        const turn = res.data?.data as TryTurn;
        setMessages((m) => [
          ...m,
          {
            id: newId(),
            role: "agent",
            content: turn.reply,
            logId: turn.logId,
            toolCalls: turn.toolCalls ?? [],
            handover: turn.handover,
          },
        ]);
        if (turn.handover) refreshLists();
      } catch (err) {
        setMessages((m) => [
          ...m,
          {
            id: newId(),
            role: "agent",
            content: extractErrorMessage(err),
            toolCalls: [],
            handover: null,
            isError: true,
          },
        ]);
      } finally {
        setSending(false);
      }
    },
    [axios, conversationId, customer, draft, sending, storeId, refreshLists],
  );

  const rate = useCallback(
    async (id: string, rating: "good" | "bad") => {
      const target = messages.find((m) => m.id === id);
      if (!target || target.role !== "agent" || !target.logId || !storeId) {
        return;
      }
      setMessages((m) =>
        m.map((x) =>
          x.id === id && x.role === "agent" ? { ...x, rating } : x,
        ),
      );
      try {
        await axios.post("/api/admin/agent/try/rate", {
          storeId,
          logId: target.logId,
          rating,
        });
        refreshLists();
      } catch {
        // A lost rating isn't worth interrupting the test for.
      }
    },
    [axios, messages, storeId, refreshLists],
  );

  return {
    messages,
    draft,
    setDraft,
    sending,
    send,
    rate,
    newChat,
    customer,
    play,
    bottomRef,
  };
}
