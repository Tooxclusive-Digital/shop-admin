import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Session } from "next-auth";
import type { AxiosInstance } from "axios";
import type { PluginKey, PluginRow } from "../types/plugin.type";
import { useNavContext, NAV_CONTEXT_KEY } from "@/features/admin-nav/hooks/use-nav-context";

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
  // Reads the nav context rather than the plugins list: the sidebar
  // already fetches it on every page, so gating a button costs nothing
  // extra. useGetPlugins stays for the Features screen, which needs the
  // in-use counts this does not carry.
  const { data, isLoading } = useNavContext(session, axios);

  if (isLoading || !data) return { enabled: true, isLoading };

  return { enabled: data.plugins[key] === true, isLoading };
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
    // Both keys: the Features screen reads PLUGINS_KEY for its in-use
    // counts, and the sidebar reads the nav context to decide what to
    // render — a toggle has to move both or the nav lags a page behind.
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: PLUGINS_KEY });
      void qc.invalidateQueries({ queryKey: NAV_CONTEXT_KEY });
    },
  });
}

const BOOKINGS_KEY = ["company-settings", "bookings"] as const;

/**
 * Bookings, shaped like a plugin row so the Plugins page can show it with
 * the others. It lives on the subscription (signup turns it on for a
 * merchant who takes bookings), not in company_settings, so it has its
 * own endpoint.
 */
export function useGetBookingsSwitch(
  session: Session | null,
  axios: AxiosInstance,
) {
  return useQuery({
    queryKey: BOOKINGS_KEY,
    enabled: !!session?.backendTokens?.accessToken,
    queryFn: async (): Promise<PluginRow> => {
      const res = await axios.get("/api/company-settings/bookings");
      return res.data.data ?? res.data;
    },
  });
}

export function useSetBookings(session: Session | null, axios: AxiosInstance) {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async ({ enabled }: { enabled: boolean }) => {
      await axios.patch("/api/company-settings/bookings", { enabled });
    },
    // The sidebar reads the nav context; the setup checklist and plan
    // gates read the subscription.
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: BOOKINGS_KEY });
      void qc.invalidateQueries({ queryKey: NAV_CONTEXT_KEY });
      void qc.invalidateQueries({ queryKey: ["subscriptions"] });
    },
  });
}
