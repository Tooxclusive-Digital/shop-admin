"use client";

import { useQuery } from "@tanstack/react-query";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";

type Session = { backendTokens?: { accessToken?: string } } | null;

type RangeParams = { from: string; to: string; storeId?: string | null };

export type TrafficSourceRow = {
  source: string;
  visits: number;
  share: number;
};

export type TrafficSources = {
  total: number;
  sources: TrafficSourceRow[];
};

export type FunnelStep = {
  step: "visits" | "add_to_cart" | "begin_checkout" | "purchase";
  sessions: number;
  rateFromPrevious: number;
};

export type ConversionFunnel = {
  steps: FunnelStep[];
  overallConversion: number;
};

function useEnabled(session: Session, params: RangeParams) {
  return Boolean(
    session?.backendTokens?.accessToken && params.from && params.to,
  );
}

function cleanParams(p: RangeParams) {
  return { from: p.from, to: p.to, storeId: p.storeId ?? undefined };
}

export function useTrafficSources(
  params: RangeParams & { limit?: number },
  session: Session,
) {
  const axios = useAxiosAuth();
  const normalized = { ...cleanParams(params), limit: params.limit ?? 10 };

  return useQuery<TrafficSources>({
    queryKey: ["analytics-dashboard-traffic-sources", normalized],
    enabled: useEnabled(session, params),
    queryFn: async () => {
      const res = await axios.get("/api/analytics/dashboard/traffic-sources", {
        params: normalized,
      });
      return res.data.data ?? res.data;
    },
  });
}

export function useConversionFunnel(params: RangeParams, session: Session) {
  const axios = useAxiosAuth();
  const normalized = cleanParams(params);

  return useQuery<ConversionFunnel>({
    queryKey: ["analytics-dashboard-funnel", normalized],
    enabled: useEnabled(session, params),
    queryFn: async () => {
      const res = await axios.get("/api/analytics/dashboard/funnel", {
        params: normalized,
      });
      return res.data.data ?? res.data;
    },
  });
}
