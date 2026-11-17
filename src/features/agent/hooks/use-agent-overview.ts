import { useQuery } from "@tanstack/react-query";
import { useSession } from "next-auth/react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import type { AgentKnows, AgentOverview } from "../types/agent";

/** What the agent has done in the last 30 days. */
export function useAgentOverview(storeId: string | undefined) {
  const axios = useAxiosAuth();
  const { data: session } = useSession();
  return useQuery({
    queryKey: ["agent-overview", storeId],
    enabled: Boolean(storeId && session?.backendTokens?.accessToken),
    staleTime: 30_000,
    queryFn: async (): Promise<AgentOverview> => {
      const res = await axios.get("/api/admin/agent/overview", {
        params: { storeId, days: 30 },
      });
      return res.data?.data as AgentOverview;
    },
  });
}

/** What the agent can see in the store, with the gaps. */
export function useAgentKnows(storeId: string | undefined) {
  const axios = useAxiosAuth();
  const { data: session } = useSession();
  return useQuery({
    queryKey: ["agent-knows", storeId],
    enabled: Boolean(storeId && session?.backendTokens?.accessToken),
    staleTime: 30_000,
    queryFn: async (): Promise<AgentKnows> => {
      const res = await axios.get("/api/admin/agent/knows", {
        params: { storeId },
      });
      return res.data?.data as AgentKnows;
    },
  });
}
