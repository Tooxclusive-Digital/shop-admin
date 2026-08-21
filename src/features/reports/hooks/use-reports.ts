"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { useSession } from "next-auth/react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import type { ReportCatalogue } from "../types/report.type";
import type {
  ExportFormat,
  ReportData,
  ReportFilterState,
} from "../types/report-data.type";

/**
 * The report catalogue, served from the backend registry.
 *
 * Fetched rather than hardcoded so a report added on the backend appears
 * here without a frontend release, and the two can never disagree about
 * what exists.
 */
export function useReportCatalogue() {
  const axios = useAxiosAuth();
  // useAxiosAuth attaches the Authorization header from an effect, which
  // runs after the first render. Without this guard the query fires
  // before the interceptor exists and sends "Bearer undefined", which
  // the backend correctly rejects as a 401.
  const { data: session } = useSession();
  const hasToken = Boolean(session?.backendTokens?.accessToken);

  return useQuery({
    queryKey: ["report-catalogue"],
    queryFn: async () => {
      const res = await axios.get("/api/reports");
      return res.data.data as ReportCatalogue;
    },
    // The catalogue only changes on deploy, so refetching on every focus
    // is wasted work.
    staleTime: 1000 * 60 * 30,
    enabled: hasToken,
  });
}

/**
 * The rows for a report, rendered on screen.
 *
 * Separate from export: a report is meant to be read, and the file is a
 * copy of it. Only fires once filters have been applied via Run, so
 * changing a date does not re-query on every keystroke.
 */
export function useReportData(
  reportKey: string,
  filters: ReportFilterState | null,
) {
  const axios = useAxiosAuth();
  const { data: session } = useSession();
  const hasToken = Boolean(session?.backendTokens?.accessToken);

  return useQuery({
    queryKey: ["report-data", reportKey, filters],
    queryFn: async () => {
      const res = await axios.get(`/api/reports/${reportKey}/data`, {
        params: filters ?? undefined,
      });
      return res.data.data as ReportData;
    },
    enabled: hasToken && Boolean(reportKey && filters),
  });
}

/** Re-runs the same query and returns a file URL. */
export function useExportReport() {
  const axios = useAxiosAuth();

  return useMutation({
    mutationFn: async (
      input: ReportFilterState & { reportKey: string; format: ExportFormat },
    ) => {
      const { reportKey, ...rest } = input;
      const res = await axios.post(`/api/reports/${reportKey}/export`, rest);
      return res.data.data as { url: string };
    },
  });
}
