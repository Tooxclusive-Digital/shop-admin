import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSession } from "next-auth/react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import type { PluginKey } from "../types/plugin.type";

/** A store's row on a plugin turned on store by store. */
export type PluginStore = {
  storeId: string;
  name: string;
  enabled: boolean;
  /** For a plugin with a per-store minimum (Bought by); else null. */
  minimum: number | null;
};

const storesKey = (key: PluginKey) =>
  ["company-settings", "plugins", key, "stores"] as const;

export function usePluginStores(key: PluginKey, enabled: boolean) {
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  return useQuery({
    queryKey: storesKey(key),
    enabled: enabled && !!session?.backendTokens?.accessToken,
    queryFn: async (): Promise<PluginStore[]> => {
      const res = await axios.get(
        `/api/company-settings/plugins/${key}/stores`,
      );
      return res.data.data ?? res.data;
    },
  });
}

export function useSetPluginStore(key: PluginKey) {
  const axios = useAxiosAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: {
      storeId: string;
      enabled?: boolean;
      minimum?: number;
    }): Promise<PluginStore[]> => {
      const { storeId, ...body } = input;
      const res = await axios.patch(
        `/api/company-settings/plugins/${key}/stores/${storeId}`,
        body,
      );
      return res.data.data ?? res.data;
    },
    onSuccess: (stores) => qc.setQueryData(storesKey(key), stores),
  });
}
