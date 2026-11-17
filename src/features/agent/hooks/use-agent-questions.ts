import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSession } from "next-auth/react";
import { toast } from "sonner";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { extractErrorMessage } from "@/shared/utils/error-handler";
import type { AgentQuestions, AgentSettings } from "../types/agent";
import { agentSettingsKey } from "./use-agent-settings";

const questionsKey = (storeId: string | undefined) => [
  "agent-questions",
  storeId,
];

/** Questions the agent couldn't answer, and replies rated bad. */
export function useAgentQuestions(storeId: string | undefined) {
  const axios = useAxiosAuth();
  const { data: session } = useSession();
  return useQuery({
    queryKey: questionsKey(storeId),
    enabled: Boolean(storeId && session?.backendTokens?.accessToken),
    staleTime: 30_000,
    queryFn: async (): Promise<AgentQuestions> => {
      const res = await axios.get("/api/admin/agent/questions", {
        params: { storeId },
      });
      return res.data?.data as AgentQuestions;
    },
  });
}

/**
 * Answers a question: the answer goes into what the agent should know,
 * and the question leaves the list.
 */
export function useTeachAgent(storeId: string) {
  const axios = useAxiosAuth();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: {
      logIds: string[];
      question: string;
      answer: string;
    }) => {
      const res = await axios.post("/api/admin/agent/questions/teach", {
        storeId,
        ...input,
      });
      return res.data?.data as { knowledge: string; updatedAt: string };
    },
    onSuccess: ({ knowledge, updatedAt }) => {
      queryClient.setQueryData<AgentSettings | null>(
        agentSettingsKey(storeId),
        (old) => (old ? { ...old, knowledge, updatedAt } : old),
      );
      void queryClient.invalidateQueries({ queryKey: questionsKey(storeId) });
      void queryClient.invalidateQueries({
        queryKey: ["agent-knows", storeId],
      });
    },
    onError: (err) => {
      toast.error(extractErrorMessage(err));
    },
  });
}

/** Takes a question off the list without an answer. */
export function useSkipAgentQuestion(storeId: string) {
  const axios = useAxiosAuth();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (logIds: string[]) => {
      await axios.post("/api/admin/agent/questions/skip", { storeId, logIds });
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: questionsKey(storeId) });
    },
    onError: (err) => {
      toast.error(extractErrorMessage(err));
    },
  });
}
