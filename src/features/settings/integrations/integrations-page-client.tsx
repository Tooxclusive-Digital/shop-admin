/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import * as React from "react";
import { useSession } from "next-auth/react";
import { useQuery } from "@tanstack/react-query";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { MdErrorOutline, MdBarChart } from "react-icons/md";
import { FaFacebook } from "react-icons/fa";
import { SiGooglecalendar, SiZoho } from "react-icons/si";
import { IntegrationRow } from "./analytics/types/analytics.types";
import { ZohoRow } from "./zoho/types/types";
import { GoogleCalendarRow } from "./google-calendar/types/types";
import { AnalyticsIntegrationsPanel } from "./analytics/ui/analytics-integrations-panel";
import { ZohoIntegrationPanel } from "./zoho/ui/zoho-integration-panel";
import { GoogleCalendarIntegrationPanel } from "./google-calendar/ui/google-calendar-integration-panel";
import { CentahrIntegrationPanel } from "./centahr/ui/centahr-integration-panel";
import { SettingsHero, type HeroIconSpec } from "@/shared/ui/settings-hero";
import Loading from "@/shared/ui/loading";
import { PlanGate } from "@/features/subscription/ui/plan-gate";
import { usePlanFeature } from "@/features/subscription/hooks/use-plan-feature";

/**
 * Why this page exists, before the list of connections — the same job
 * PluginsHero does for Plugins, since the two pages answer the same
 * underlying question. Reproduced as its own icon spec here rather than
 * pulled from INTEGRATIONS (which only covers the two analytics
 * providers): Google Calendar and Zoho are configured through their own
 * panels below, not that config array, so their icons/brand colours are
 * listed directly.
 */
function IntegrationsHero({
  analyticsRows,
  googleCalendarConnected,
  zohoConnected,
  hasZohoAccess,
}: {
  analyticsRows: IntegrationRow[];
  googleCalendarConnected: boolean;
  zohoConnected: boolean;
  /** Zoho is Enterprise-only — omitted from the cluster entirely for a
   * self-serve plan rather than shown dimmed, matching how the panel
   * itself is hidden below (see the PlanGate around ZohoIntegrationPanel). */
  hasZohoAccess: boolean;
}) {
  const isProviderEnabled = (provider: string) =>
    analyticsRows.some((r) => r.provider === provider && r.enabled);

  const icons: HeroIconSpec[] = [
    {
      key: "ga4",
      icon: MdBarChart,
      accent: "#F9AB00",
      active: isProviderEnabled("ga4"),
    },
    {
      key: "meta_pixel",
      icon: FaFacebook,
      accent: "#1877F2",
      active: isProviderEnabled("meta_pixel"),
    },
    {
      key: "google_calendar",
      icon: SiGooglecalendar,
      accent: "#4285F4",
      active: googleCalendarConnected,
    },
    ...(hasZohoAccess
      ? [
          {
            key: "zoho",
            icon: SiZoho,
            accent: "#C8202F",
            active: zohoConnected,
          } satisfies HeroIconSpec,
        ]
      : []),
  ];

  return (
    <SettingsHero
      title="Integrations"
      tagline="Connect the tools you already use."
      icons={icons}
    >
      <p className="text-sm leading-relaxed text-foreground/80">
        Send storefront traffic to the analytics you already read, sync bookings
        to a calendar your team checks, or connect Zoho Books — each one is
        opt-in, and nothing here changes how your store works until you turn it
        on.
      </p>
    </SettingsHero>
  );
}

export function IntegrationsPageClient() {
  const axios = useAxiosAuth();
  const { activeStoreId } = useStoreScope();
  const { data: session } = useSession();

  const accessToken = session?.backendTokens.accessToken as string | undefined;
  const enabled = Boolean(activeStoreId && accessToken);

  // zohoIntegration is Enterprise-only and now actually enforced
  // server-side — fetching it on a self-serve plan would just 403 on
  // every load and take the whole page down with a hard error (see
  // zohoErr below), so the query itself is gated, not just the panel.
  const { hasAccess: hasZohoAccess, isLoading: zohoAccessLoading } =
    usePlanFeature("zohoIntegration");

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
    enabled,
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
    enabled,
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
      <div className="p-8">
        <div className="flex items-center gap-2 text-yellow-700">
          <MdErrorOutline size={20} />
          <span className="font-medium">No active store selected</span>
        </div>
        <p className="mt-2 text-sm text-muted-foreground">
          Select a store to manage integrations.
        </p>
      </div>
    );
  }

  if (!accessToken) {
    return (
      <div className="p-8">
        <div className="flex items-center gap-2 text-yellow-700">
          <MdErrorOutline size={20} />
          <span className="font-medium">Not authenticated</span>
        </div>
        <p className="mt-2 text-sm text-muted-foreground">
          Please sign in again to manage integrations.
        </p>
      </div>
    );
  }

  const zohoIsNotConnected = (zohoQuery.error as any)?.response?.status === 404;
  const googleCalendarIsNotConnected =
    (googleCalendarQuery.error as any)?.response?.status === 404;

  const isLoadingAny =
    analyticsQuery.isLoading ||
    zohoAccessLoading ||
    (hasZohoAccess && zohoQuery.isLoading) ||
    googleCalendarQuery.isLoading;
  if (isLoadingAny) {
    return <Loading />;
  }

  const analyticsErr = analyticsQuery.isError
    ? (analyticsQuery.error as any)
    : null;
  const zohoErr =
    hasZohoAccess && zohoQuery.isError && !zohoIsNotConnected
      ? (zohoQuery.error as any)
      : null;
  const googleCalendarErr =
    googleCalendarQuery.isError && !googleCalendarIsNotConnected
      ? (googleCalendarQuery.error as any)
      : null;

  if (analyticsErr || zohoErr || googleCalendarErr) {
    const lines: string[] = [];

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
      <div className="p-8">
        <div className="flex items-center gap-2 text-red-600">
          <MdErrorOutline size={20} />
          <span className="font-medium">Error</span>
        </div>
        <div className="mt-2 space-y-1 text-sm">
          {lines.map((l, i) => (
            <p key={i}>{l}</p>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto space-y-10">
      <IntegrationsHero
        analyticsRows={analyticsQuery.data ?? []}
        googleCalendarConnected={
          !googleCalendarIsNotConnected && !!googleCalendarQuery.data?.isActive
        }
        zohoConnected={!zohoIsNotConnected && !!zohoQuery.data?.isActive}
        hasZohoAccess={hasZohoAccess}
      />
      <AnalyticsIntegrationsPanel
        rows={analyticsQuery.data ?? []}
        activeStoreId={activeStoreId}
        accessToken={accessToken}
        queryKey={analyticsQueryKey as unknown as any[]}
      />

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

      {/* Company-wide, not per store: staff access across every store. */}
      <CentahrIntegrationPanel />

      {/* zohoIntegration is Enterprise-only — the backend now 403s every
          Zoho route for a self-serve plan. Hidden outright rather than
          shown as a locked upgrade card: Zoho is a negotiated Enterprise
          integration, not something a self-serve merchant would ever be
          expected to want or upgrade for. */}
      <PlanGate feature="zohoIntegration" mode="hide">
        <ZohoIntegrationPanel
          row={zohoIsNotConnected ? null : (zohoQuery.data ?? null)}
          activeStoreId={activeStoreId}
          accessToken={accessToken}
          queryKey={zohoQueryKey as unknown as any[]}
        />
      </PlanGate>
    </div>
  );
}
