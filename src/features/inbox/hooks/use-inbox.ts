import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSession } from "next-auth/react";
import { toast } from "sonner";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { extractErrorMessage } from "@/shared/utils/error-handler";
import type {
  InboxChannel,
  InboxConversation,
  InboxCounts,
  InboxTab,
  InboxThread,
} from "../types/inbox";

// Chats refresh themselves: the list and counts every few seconds, an open
// chat faster, so a customer's message shows up without a reload.
const LIST_MS = 5000;
const THREAD_MS = 3000;
// The sidebar's Chats row and badge, on every page: far less often. It
// polled at the Chats page's 5 seconds, from every open tab (Tyler,
// 2026-11-21: "something is making this call constantly").
export const INBOX_BADGE_MS = 30_000;

/** Tab counts, unread, and who the agent is. Every 5 seconds on the
 * Chats page; callers elsewhere pass a slower `intervalMs`. With a
 * channel, the tabs count that channel's chats alone. */
export function useInboxCounts(
  storeId: string | undefined,
  enabled = true,
  intervalMs = LIST_MS,
  channel?: InboxChannel,
) {
  const axios = useAxiosAuth();
  const { data: session } = useSession();
  return useQuery({
    queryKey: ["inbox-counts", storeId, channel ?? "all"],
    enabled: Boolean(enabled && storeId && session?.backendTokens?.accessToken),
    refetchInterval: intervalMs,
    // Changing the channel keeps the tabs on screen while it counts.
    placeholderData: (previous, query) =>
      query?.queryKey[1] === storeId ? previous : undefined,
    queryFn: async (): Promise<InboxCounts> => {
      const res = await axios.get("/api/admin/inbox/counts", {
        params: { storeId, channel },
      });
      return res.data?.data as InboxCounts;
    },
  });
}

export function useInboxList(
  storeId: string | undefined,
  tab: InboxTab,
  channel?: InboxChannel,
) {
  const axios = useAxiosAuth();
  const { data: session } = useSession();
  return useQuery({
    queryKey: ["inbox-list", storeId, tab, channel ?? "all"],
    enabled: Boolean(storeId && session?.backendTokens?.accessToken),
    refetchInterval: LIST_MS,
    queryFn: async (): Promise<InboxConversation[]> => {
      const res = await axios.get("/api/admin/inbox/conversations", {
        params: { storeId, tab, channel },
      });
      return (res.data?.data ?? []) as InboxConversation[];
    },
  });
}

export function useInboxThread(conversationId: string | null) {
  const axios = useAxiosAuth();
  const { data: session } = useSession();
  return useQuery({
    queryKey: ["inbox-thread", conversationId],
    enabled: Boolean(conversationId && session?.backendTokens?.accessToken),
    refetchInterval: THREAD_MS,
    queryFn: async (): Promise<InboxThread> => {
      const res = await axios.get(
        `/api/admin/inbox/conversations/${conversationId}`,
      );
      return res.data?.data as InboxThread;
    },
  });
}

/** Everything a change to a chat touches: refetched together. */
function useRefresh() {
  const queryClient = useQueryClient();
  return () => {
    void queryClient.invalidateQueries({ queryKey: ["inbox-thread"] });
    void queryClient.invalidateQueries({ queryKey: ["inbox-list"] });
    void queryClient.invalidateQueries({ queryKey: ["inbox-counts"] });
  };
}

/** The team's reply. Replying takes the chat over from the agent. */
export function useInboxReply(conversationId: string) {
  const axios = useAxiosAuth();
  const refresh = useRefresh();
  return useMutation({
    mutationFn: async (body: string) => {
      await axios.post(
        `/api/admin/inbox/conversations/${conversationId}/messages`,
        { body },
      );
    },
    onSuccess: refresh,
    onError: (err) => toast.error(extractErrorMessage(err)),
  });
}

/** Take over, hand back, close or reopen. */
export function useInboxAction(conversationId: string) {
  const axios = useAxiosAuth();
  const refresh = useRefresh();
  return useMutation({
    mutationFn: async (
      action: "take-over" | "hand-back" | "close" | "reopen",
    ) => {
      const base = `/api/admin/inbox/conversations/${conversationId}`;
      if (action === "close" || action === "reopen") {
        await axios.post(`${base}/status`, {
          status: action === "close" ? "closed" : "open",
        });
      } else {
        await axios.post(`${base}/${action}`);
      }
    },
    onSuccess: refresh,
    onError: (err) => toast.error(extractErrorMessage(err)),
  });
}
