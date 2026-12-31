import { useQuery } from "@tanstack/react-query";
import type { Session } from "next-auth";
import type { AxiosInstance } from "axios";
import type { PluginKey } from "@/features/settings/plugins/types/plugin.type";

/** Mirrors backend's NavContext (src/domains/nav/nav.service.ts). */
export type NavContext = {
  /** The signed-in person's role, for rows that go by role. */
  role?: string;
  plan: {
    name: string | null;
    status: string | null;
    trialEndsAt: string | null;
    currentPeriodEnd: string | null;
  };
  bookingsEnabled: boolean;
  plugins: Record<PluginKey, boolean>;
  capabilities: {
    hasProducts: boolean;
    hasMultipleLocations: boolean;
  };
};

export const NAV_CONTEXT_KEY = ["nav", "context"] as const;

/**
 * Everything the sidebar needs to decide what to render, in one call.
 *
 * It replaces four: the subscription (for the plan, bookings and
 * hasProducts), and the plugins list. Those grew separately — a flag
 * went wherever a request already existed — so the nav ended up
 * rendering in stages as each resolved, which is why anything reading
 * them had to default to "show" while loading.
 *
 * Badge counts stay on their own hooks: they are store-scoped and
 * change as orders arrive, where this changes rarely and belongs to the
 * company. Folding them in would mean refetching the plan and every
 * plugin to keep a number fresh.
 */
export function useNavContext(session: Session | null, axios: AxiosInstance) {
  return useQuery({
    queryKey: NAV_CONTEXT_KEY,
    enabled: !!session?.backendTokens?.accessToken,
    queryFn: async (): Promise<NavContext> => {
      const res = await axios.get("/api/nav");
      return res.data.data ?? res.data;
    },
    // Plan, plugins and capabilities change when the merchant changes
    // them, not on a timer — and the mutations that change them
    // invalidate this key directly.
    staleTime: 5 * 60 * 1000,
  });
}
