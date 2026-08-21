"use client";

import { useSession } from "next-auth/react";
import { useQuery } from "@tanstack/react-query";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";

export function parsePermissions(raw: unknown): string[] {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw;
  if (typeof raw === "string") {
    try {
      return JSON.parse(raw) as string[];
    } catch {
      return [];
    }
  }
  return [];
}

/**
 * The signed-in user's permissions, fetched rather than carried in the
 * session cookie.
 *
 * An owner holds 716 permissions — roughly 16KB of JSON, ~22KB once
 * signed — which next-auth splits into six cookie chunks sent on every
 * request. That overflows the 8KB header limit Fastify and most proxies
 * impose, and the failure surfaces as a CORS error rather than anything
 * pointing at cookie size.
 *
 * Fetched once and held for the session: permissions change when a role
 * is edited, which is rare and already requires a reload to take effect.
 */
export function useAuthPermissions() {
  const { data: session, status } = useSession();
  const axios = useAxiosAuth();
  const hasToken = Boolean(session?.backendTokens?.accessToken);

  const { data, isPending, isError } = useQuery({
    queryKey: ["auth-permissions", session?.user?.email],
    queryFn: async () => {
      const res = await axios.get("/api/permissions/me");
      const parsed = parsePermissions(res.data?.data);
      // An empty list is almost certainly a failure rather than a user
      // with no rights — every role has permissions. Throwing lets React
      // Query retry instead of caching emptiness forever, which would
      // leave the sidebar blank for the rest of the session.
      if (!parsed.length) throw new Error("Empty permission list");
      return parsed;
    },
    enabled: hasToken,
    staleTime: Infinity,
    gcTime: Infinity,
    retry: 3,
    retryDelay: (attempt) => Math.min(1000 * 2 ** attempt, 8000),
  });

  return {
    permissions: data ?? [],
    /**
     * True while permissions are unknown — still loading, or failed.
     *
     * Callers that hide UI on a missing permission need this: an empty
     * list is indistinguishable from "not loaded yet", and treating the
     * two the same makes a failed request look like a user with no
     * access.
     */
    isResolving: hasToken && (isPending || isError),
    isError,
    status,
    session,
  };
}
