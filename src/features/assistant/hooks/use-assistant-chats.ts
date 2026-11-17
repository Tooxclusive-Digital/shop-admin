import { useQuery } from "@tanstack/react-query";
import { useSession } from "next-auth/react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import type { AssistantChat } from "../ui/assistant-chats-panel";

export const assistantChatsKey = (storeId: string | undefined) => [
  "assistant-chats",
  storeId,
];

type ChatRow = { id: string; title: string; updatedAt: string };

/**
 * When a chat last had a turn, as the panel groups it: Today, Yesterday,
 * Previous 7 days, Previous 30 days, then Older (chats go after 90 days).
 * By this device's calendar days.
 */
export function chatGroup(updatedAt: string | Date, now = new Date()): string {
  const day = (d: Date) =>
    new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const daysAgo = Math.round(
    (day(now) - day(new Date(updatedAt))) / 86_400_000,
  );
  if (daysAgo <= 0) return "Today";
  if (daysAgo === 1) return "Yesterday";
  if (daysAgo < 7) return "Previous 7 days";
  if (daysAgo < 30) return "Previous 30 days";
  return "Older";
}

/**
 * This person's AI Assistant chats in the store, newest first. A backend
 * without saved chats answers 404: that reads as none, not an error.
 */
export function useAssistantChats(storeId: string | undefined) {
  const axios = useAxiosAuth();
  const { data: session } = useSession();

  return useQuery({
    queryKey: assistantChatsKey(storeId),
    enabled: Boolean(storeId && session?.backendTokens?.accessToken),
    staleTime: 30_000,
    queryFn: async (): Promise<AssistantChat[]> => {
      try {
        const res = await axios.get("/api/admin/assistant/sessions", {
          params: { storeId },
        });
        const rows: ChatRow[] = res.data?.data ?? res.data ?? [];
        return rows.map((row) => ({
          id: row.id,
          title: row.title,
          group: chatGroup(row.updatedAt),
        }));
      } catch {
        return [];
      }
    },
  });
}
