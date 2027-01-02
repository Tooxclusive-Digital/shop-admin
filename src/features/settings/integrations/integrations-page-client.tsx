/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import * as React from "react";
import { useSession } from "next-auth/react";
import { useQuery } from "@tanstack/react-query";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { useAuthPermissions } from "@/lib/auth/use-permissions";
import { Plug } from "lucide-react";
import { IntegrationRow } from "./analytics/types/analytics.types";
import { ZohoRow } from "./zoho/types/types";
import { GoogleCalendarRow } from "./google-calendar/types/types";
import { AnalyticsIntegrationsPanel } from "./analytics/ui/analytics-integrations-panel";
import { ZohoIntegrationPanel } from "./zoho/ui/zoho-integration-panel";
import { GoogleCalendarIntegrationPanel } from "./google-calendar/ui/google-calendar-integration-panel";
import { CentahrIntegrationPanel } from "./centahr/ui/centahr-integration-panel";
import { InstagramIntegrationPanel } from "./instagram/ui/instagram-integration-panel";
import { EmptyState } from "@/shared/ui/empty-state";
import PageHeader from "@/shared/ui/page-header";
import Loading from "@/shared/ui/loading";
import { PlanGate } from "@/features/subscription/ui/plan-gate";
import { usePlanFeature } from "@/features/subscription/hooks/use-plan-feature";

export function IntegrationsPageClient() {
  const axios = useAxiosAuth();
  const { activeStoreId } = useStoreScope();
  const { data: session } = useSession();

  const accessToken = session?.backendTokens.accessToken as string | undefined;
  const enabled = Boolean(activeStoreId && accessToken);

  // A card the person has no permission for is left out, and never asked
  // for: a manager comes here for Instagram alone, and one refused request
  // would take the whole page down (see the errors below).
  const {
    permissions,
    isResolving: permissionsResolving,
    isError: permissionsFailed,
  } = useAuthPermissions();
  const canReadAnalytics = permissions.includes("integrations.analytics.read");
  const canReadZoho = permissions.includes("integrations.zoho.read");
  // The backend checks Zoho's permission for Google Calendar too, for now.
  const canReadGoogleCalendar = canReadZoho;

  // zohoIntegration is Enterprise-only and now actually enforced
  // server-side — fetching it on a self-serve plan would just 403 on
  // every load and take the whole page down with a hard error (see
  // zohoErr below), so the query itself is gated, not just the panel.
  const { hasAccess: planHasZoho, isLoading: zohoAccessLoading } =
    usePlanFeature("zohoIntegration");
  const hasZohoAccess = planHasZoho && canReadZoho;

  const analyticsQueryKey = React.useMemo(
    () => ["integrations", "analytics", "admin", activeStoreId] as const,
    [activeStoreId],
  );
  const zohoQueryKey = React.useMemo(
    () => ["integrations", "zoho", "admin", activeStoreId] as const,
    [activeStoreId],
  );
  const googleCalendarQueryKey = React.useMemo(
    () => ["integrations", "google-calendar", "admin", activeStoreId] as const,
    [activeStoreId],
  );

  const analyticsQuery = useQuery({
    queryKey: analyticsQueryKey,
    enabled: enabled && canReadAnalytics,
    queryFn: async () => {
      const res = await axios.get(`/api/integrations/analytics/admin`, {
        params: { storeId: activeStoreId },
      });
      // ResponseInterceptor wraps every response as { status, data },
      // so the array is res.data.data, not res.data — res.data ?? []
      // returned the envelope object itself, which has no .some/.map.
      // Falls back to res.data if a caller ever hits an unwrapped
      // endpoint, so this doesn't silently swallow a real array either.
      const body = res.data;
      return (
        Array.isArray(body) ? body : (body?.data ?? [])
      ) as IntegrationRow[];
    },
  });

  const zohoQuery = useQuery({
    queryKey: zohoQueryKey,
    enabled: enabled && hasZohoAccess,
    queryFn: async () => {
      const res = await axios.get(`/api/integrations/zoho/admin`, {
        params: { storeId: activeStoreId },
      });
      return (res.data?.data ?? null) as ZohoRow | null;
    },
    retry: (failureCount, err: any) => {
      const code = err?.response?.status;
      if (code === 404) return false; // "not connected yet"
      return failureCount < 2;
    },
  });

  const googleCalendarQuery = useQuery({
    queryKey: googleCalendarQueryKey,
    enabled: enabled && canReadGoogleCalendar,
    queryFn: async () => {
      const res = await axios.get(`/api/integrations/google-calendar/admin`, {
        params: { storeId: activeStoreId },
      });
      return (res.data?.data ?? null) as GoogleCalendarRow | null;
    },
    retry: (failureCount, err: any) => {
      const code = err?.response?.status;
      if (code === 404) return false; // "not connected yet"
      return failureCount < 2;
    },
  });

  // ---------- shared page gates ----------
  if (!activeStoreId) {
    return (
      <>
        <PageHeader title="Integrations" />
        <EmptyState
          icon={<Plug />}
          title="Choose a store"
          description="Each store has its own integrations. Pick one in the store switcher."
        />
      </>
    );
  }

  if (!accessToken) {
    return (
      <>
        <PageHeader title="Integrations" />
        <EmptyState
          icon={<Plug />}
          title="You've been signed out"
          description="Sign in again to change your integrations."
        />
      </>
    );
  }

  const zohoIsNotConnected = (zohoQuery.error as any)?.response?.status === 404;
  const googleCalendarIsNotConnected =
    (googleCalendarQuery.error as any)?.response?.status === 404;

  const isLoadingAny =
    (permissionsResolving && !permissionsFailed) ||
    analyticsQuery.isLoading ||
    zohoAccessLoading ||
    (hasZohoAccess && zohoQuery.isLoading) ||
    googleCalendarQuery.isLoading;
  if (isLoadingAny) {
    return <Loading />;
  }

  const analyticsErr =
    canReadAnalytics && analyticsQuery.isError
      ? (analyticsQuery.error as any)
      : null;
  const zohoErr =
    hasZohoAccess && zohoQuery.isError && !zohoIsNotConnected
      ? (zohoQuery.error as any)
      : null;
  const googleCalendarErr =
    canReadGoogleCalendar &&
    googleCalendarQuery.isError &&
    !googleCalendarIsNotConnected
      ? (googleCalendarQuery.error as any)
      : null;

  if (permissionsFailed || analyticsErr || zohoErr || googleCalendarErr) {
    const lines: string[] = [];

    if (permissionsFailed) {
      lines.push("Your access couldn't be checked. Reload the page.");
    }

    if (analyticsErr) {
      lines.push(
        String(
          analyticsErr?.response?.data?.message ??
            analyticsErr?.message ??
            "Failed to load analytics integrations",
        ),
      );
    }

    if (zohoErr) {
      lines.push(
        String(
          zohoErr?.response?.data?.message ??
            zohoErr?.message ??
            "Failed to load Zoho integration",
        ),
      );
    }

    if (googleCalendarErr) {
      lines.push(
        String(
          googleCalendarErr?.response?.data?.message ??
            googleCalendarErr?.message ??
            "Failed to load Google Calendar integration",
        ),
      );
    }

    return (
      <>
        <PageHeader title="Integrations" />
        <EmptyState
          icon={<Plug />}
          title="Integrations didn't load"
          description={lines.join(" ")}
        />
      </>
    );
  }

  return (
    <>
      <PageHeader title="Integrations" />

      {/* One grid: each panel is its own cards. */}
      <div className="grid items-stretch gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {canReadAnalytics && (
          <AnalyticsIntegrationsPanel
            rows={analyticsQuery.data ?? []}
            activeStoreId={activeStoreId}
            accessToken={accessToken}
            queryKey={analyticsQueryKey as unknown as any[]}
          />
        )}

        {canReadGoogleCalendar && (
          <GoogleCalendarIntegrationPanel
            row={
              googleCalendarIsNotConnected
                ? null
                : (googleCalendarQuery.data ?? null)
            }
            activeStoreId={activeStoreId}
            accessToken={accessToken}
            queryKey={googleCalendarQueryKey as unknown as any[]}
          />
        )}

        {/* Hidden until the company can connect it. Keyed by store: one
            store's sign-in, and its errors, aren't the next one's. */}
        <InstagramIntegrationPanel
          key={activeStoreId}
          storeId={activeStoreId}
        />

        {/* Company-wide, not per store: staff access across every store. */}
        <CentahrIntegrationPanel />

        {/* zohoIntegration is Enterprise-only — the backend now 403s every
          Zoho route for a self-serve plan. Hidden outright rather than
          shown as a locked upgrade card: Zoho is a negotiated Enterprise
          integration, not something a self-serve merchant would ever be
          expected to want or upgrade for. */}
        {canReadZoho && (
          <PlanGate feature="zohoIntegration" mode="hide">
            <ZohoIntegrationPanel
              row={zohoIsNotConnected ? null : (zohoQuery.data ?? null)}
              activeStoreId={activeStoreId}
              accessToken={accessToken}
              queryKey={zohoQueryKey as unknown as any[]}
            />
          </PlanGate>
        )}
      </div>
    </>
  );
}
