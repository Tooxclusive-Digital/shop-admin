import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Session } from "next-auth";
import type { AxiosInstance } from "axios";
import type { PluginKey, PluginRow } from "../types/plugin.type";

const PLUGINS_KEY = ["company-settings", "plugins"] as const;

/**
 * Features a merchant opts into rather than ones we assume.
 *
 * A shop selling handmade goods never prints a barcode; a consultant
 * taking appointments never sends a campaign. Everything was shown to
 * everyone, which made the product feel like homework on signup — and
 * for barcodes it also cost real work server-side, a PNG rendered and
 * uploaded per variant for merchants who will never print a label.
 *
 * Backed by company_settings' `plugins.` prefix, not the subscription:
 * the plan governs what is *available*, a plugin governs what the
 * merchant has *turned on*.
 */
export function useGetPlugins(session: Session | null, axios: AxiosInstance) {
  return useQuery({
    queryKey: PLUGINS_KEY,
    enabled: !!session?.backendTokens?.accessToken,
    queryFn: async (): Promise<PluginRow[]> => {
      const res = await axios.get("/api/company-settings/plugins");
      return res.data.data ?? res.data;
    },
  });
}

/**
 * One plugin's state, for gating a nav entry or a button.
 *
 * Defaults to `true` while the request is in flight, matching how the
 * nav treats `hasProducts`: a feature that flickers away after load is
 * worse than one that appears a moment late, and a merchant who has it
 * on should never see it vanish on every page load.
 */
export function usePlugin(
  key: PluginKey,
  session: Session | null,
  axios: AxiosInstance,
) {
  const { data, isLoading } = useGetPlugins(session, axios);

  if (isLoading || !data) return { enabled: true, isLoading };

  return {
    enabled: data.find((p) => p.key === key)?.enabled === true,
    isLoading,
  };
}

export function useSetPlugin(session: Session | null, axios: AxiosInstance) {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async ({
      key,
      enabled,
    }: {
      key: PluginKey;
      enabled: boolean;
    }) => {
      await axios.patch("/api/company-settings/plugins", { key, enabled });
    },
    // The in-use counts move with the state, and the nav reads the same
    // query — so one invalidation updates the Features screen and the
    // sidebar together.
    onSuccess: () => qc.invalidateQueries({ queryKey: PLUGINS_KEY }),
  });
}
