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

/**
 * The "[name] is answering" switch. Off, every chat waits for the team; the
 * rest of the settings stay as they are.
 */
export function useSetAgentPaused(storeId: string | undefined) {
  const axios = useAxiosAuth();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      settings,
      paused,
    }: {
      settings: AgentSettings;
      paused: boolean;
    }) => {
      const payload: SaveAgentSettings = {
        storeId: storeId as string,
        name: settings.name,
        persona: settings.persona,
        tone: settings.tone,
        voice: settings.voice,
        greeting: settings.greeting,
        ownerReference: settings.ownerReference,
        paused,
      };
      const res = await axios.put("/api/admin/agent/settings", payload);
      return res.data?.data as AgentSettings;
    },
    onSuccess: (saved) => {
      queryClient.setQueryData(agentSettingsKey(storeId), saved);
      void queryClient.invalidateQueries({ queryKey: ["inbox-counts"] });
      toast.success(
        saved.paused
          ? `${saved.name} is paused. Your team answers every chat.`
          : `${saved.name} is answering again`,
      );
    },
    onError: (err) => {
      toast.error(extractErrorMessage(err));
    },
  });
}
