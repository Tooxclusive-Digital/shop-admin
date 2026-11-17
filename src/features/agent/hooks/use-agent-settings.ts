import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSession } from "next-auth/react";
import { toast } from "sonner";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { extractErrorMessage } from "@/shared/utils/error-handler";
import type { AgentSettings, SaveAgentSettings } from "../types/agent";

export const agentSettingsKey = (storeId: string | undefined) => [
  "agent-settings",
  storeId,
];

/**
 * The store's sales agent, or null before it's set up. Only owners and
 * managers may read it (stores.update); anyone else gets null, so the
 * sidebar simply shows "Temi".
 */
export function useAgentSettings(storeId: string | undefined, enabled = true) {
  const axios = useAxiosAuth();
  const { data: session } = useSession();
  return useQuery({
    queryKey: agentSettingsKey(storeId),
    enabled: Boolean(enabled && storeId && session?.backendTokens?.accessToken),
    staleTime: 60_000,
    queryFn: async (): Promise<AgentSettings | null> => {
      const res = await axios.get("/api/admin/agent/settings", {
        params: { storeId },
      });
      return (res.data?.data ?? null) as AgentSettings | null;
    },
  });
}

export function useSaveAgentSettings() {
  const axios = useAxiosAuth();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: SaveAgentSettings) => {
      const res = await axios.put("/api/admin/agent/settings", payload);
      return res.data?.data as AgentSettings;
    },
    onSuccess: (saved, payload) => {
      queryClient.setQueryData(agentSettingsKey(payload.storeId), saved);
      toast.success(`${saved.name} saved`);
    },
    onError: (err) => {
      toast.error(extractErrorMessage(err));
    },
  });
}
