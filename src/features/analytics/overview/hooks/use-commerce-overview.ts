"use client";

import { useQuery } from "@tanstack/react-query";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import type {
  DashboardRangeParams,
  CommerceCards,
  SalesTimeseriesPoint,
  TopProductRow,
  RecentOrderRow,
  OrdersByChannelPoint,
  CommerceGrossSalesCards,
  LatestPaymentRow,
  VatSummary,
  AccountsReceivable,
} from "../../overview/types/commerce-analytics.type";

/** ✅ only for Sales over time */
export type SalesChartPreset =
  | "30m"
  | "12h"
  | "today"
  | "yesterday"
  | "last_week"
  | "last_month"
  | "7d"
  | "30d"
  | "90d"
  | "365d"
  | "12m";

export function useCommerceCards(
  params: DashboardRangeParams,
  session?: { backendTokens?: { accessToken?: string } } | null,
) {
  const axios = useAxiosAuth();
  const hasToken = Boolean(session?.backendTokens?.accessToken);

  const normalized = {
    from: params.from,
    to: params.to,
    storeId: params.storeId ?? undefined,
  };

  return useQuery({
    queryKey: ["analytics-commerce-cards", normalized],
    queryFn: async () => {
      const res = await axios.get("/api/analytics/commerce/admin/cards", {
        params: normalized,
      });
      return (res.data.data ?? res.data) as CommerceCards;
    },
    enabled: hasToken && !!normalized.from && !!normalized.to,
  });
}

export function useCommerceGrossSalesCards(
  params: DashboardRangeParams,
  session?: { backendTokens?: { accessToken?: string } } | null,
) {
  const axios = useAxiosAuth();
  const hasToken = Boolean(session?.backendTokens?.accessToken);

  const normalized = {
    from: params.from,
    to: params.to,
    storeId: params.storeId ?? undefined,
  };

  return useQuery<CommerceGrossSalesCards>({
    queryKey: ["analytics-commerce-gross-sales-cards", normalized],
    queryFn: async () => {
      const res = await axios.get(
        "/api/analytics/commerce/admin/gross-sales-cards",
        { params: normalized },
      );
      return (res.data.data ?? res.data) as CommerceGrossSalesCards;
    },
    enabled: hasToken && !!normalized.from && !!normalized.to,
  });
}

/** ✅ ONLY THIS uses preset */
export function useCommerceSalesTimeseries(
  params: {
    /** A named range. Dates, when given too, win (on a backend that takes
     * them), so a caller can send both while older backends catch up. */
    preset?: SalesChartPreset;
    from?: string;
    to?: string;
    bucket?: "15m" | "day" | "month";
    /** Order channels, comma-separated. Undefined: every channel. */
    channel?: string;
    storeId?: string | null;
  },
  session?: { backendTokens?: { accessToken?: string } } | null,
) {
  const axios = useAxiosAuth();
  const hasToken = Boolean(session?.backendTokens?.accessToken);

  const normalized = {
    preset: params.preset,
    from: params.from,
    to: params.to,
    bucket: params.from && params.to ? params.bucket : undefined,
    channel: params.channel || undefined,
    storeId: params.storeId ?? undefined,
  };

  return useQuery<SalesTimeseriesPoint[]>({
    queryKey: ["analytics-commerce-sales-timeseries", normalized],
    queryFn: async () => {
      const res = await axios.get(
        "/api/analytics/commerce/admin/sales-timeseries",
        { params: normalized },
      );
      return (res.data.data ?? res.data) as SalesTimeseriesPoint[];
    },
    enabled:
      hasToken &&
      (!!normalized.preset || (!!normalized.from && !!normalized.to)),
  });
}

export function useCommerceTopProducts(
  params: DashboardRangeParams & { limit?: number; by?: "revenue" | "units" },
  session?: { backendTokens?: { accessToken?: string } } | null,
) {
  const axios = useAxiosAuth();
  const hasToken = Boolean(session?.backendTokens?.accessToken);

  const normalized = {
    from: params.from,
    to: params.to,
    storeId: params.storeId ?? undefined,
    limit: params.limit ?? 10,
    by: params.by ?? "revenue",
  };

  return useQuery({
    queryKey: ["analytics-commerce-top-products", normalized],
    queryFn: async () => {
      const res = await axios.get(
        "/api/analytics/commerce/admin/top-products",
        {
          params: normalized,
        },
      );
      return (res.data.data ?? res.data) as TopProductRow[];
    },
    enabled: hasToken && !!normalized.from && !!normalized.to,
  });
}

export function useCommerceRecentOrders(
  params: DashboardRangeParams & {
    limit?: number;
    includeUnpaid?: boolean;
    orderBy?: "paidAt" | "createdAt";
    itemsPerOrder?: number;
    status?: string;
    channel?: string;
  },
  session?: { backendTokens?: { accessToken?: string } } | null,
) {
  const axios = useAxiosAuth();
  const hasToken = Boolean(session?.backendTokens?.accessToken);

  const normalized = {
    from: params.from,
    to: params.to,
    storeId: params.storeId ?? undefined,
    limit: params.limit ?? 5,
    includeUnpaid: params.includeUnpaid ?? true,
    orderBy: params.orderBy ?? "createdAt",
    itemsPerOrder: params.itemsPerOrder ?? 3,
    status: params.status ?? undefined,
    channel: params.channel ?? undefined,
  };

  return useQuery<RecentOrderRow[]>({
    queryKey: ["analytics-commerce-recent-orders", normalized],
    queryFn: async () => {
      const res = await axios.get(
        "/api/analytics/commerce/admin/recent-orders",
        { params: normalized },
      );
      return (res.data.data ?? res.data) as RecentOrderRow[];
    },
    enabled: hasToken && !!normalized.from && !!normalized.to,
  });
}

export function useCommerceOrdersByChannel(
  params: DashboardRangeParams & { metric?: "orders" | "revenue" },
  session?: { backendTokens?: { accessToken?: string } } | null,
) {
  const axios = useAxiosAuth();
  const hasToken = Boolean(session?.backendTokens?.accessToken);

  const normalized = {
    from: params.from,
    to: params.to,
    storeId: params.storeId ?? undefined,
    metric: params.metric ?? "orders",
  };

  return useQuery<OrdersByChannelPoint[]>({
    queryKey: ["analytics-commerce-orders-by-channel", normalized],
    queryFn: async () => {
      const res = await axios.get(
        "/api/analytics/commerce/admin/orders-by-channel",
        { params: normalized },
      );
      return (res.data.data ?? res.data) as OrdersByChannelPoint[];
    },
    enabled: hasToken && !!normalized.from && !!normalized.to,
  });
}

export function useCommerceLatestPayments(
  params: DashboardRangeParams & { limit?: number },
  session?: { backendTokens?: { accessToken?: string } } | null,
) {
  const axios = useAxiosAuth();
  const hasToken = Boolean(session?.backendTokens?.accessToken);

  const normalized = {
    from: params.from,
    to: params.to,
    storeId: params.storeId ?? undefined,
    limit: params.limit ?? 10,
  };

  return useQuery<LatestPaymentRow[]>({
    queryKey: ["analytics-commerce-latest-payments", normalized],
    queryFn: async () => {
      const res = await axios.get(
        "/api/analytics/commerce/admin/latest-payments",
        { params: normalized },
      );
      return (res.data.data ?? res.data) as LatestPaymentRow[];
    },
    enabled: hasToken && !!normalized.from && !!normalized.to,
  });
}

export function useVatSummary(
  params: DashboardRangeParams,
  session?: { backendTokens?: { accessToken?: string } } | null,
) {
  const axios = useAxiosAuth();
  const hasToken = Boolean(session?.backendTokens?.accessToken);

  const normalized = {
    from: params.from,
    to: params.to,
    storeId: params.storeId ?? undefined,
  };

  return useQuery<VatSummary>({
    queryKey: ["analytics-commerce-vat-summary", normalized],
    queryFn: async () => {
      const res = await axios.get("/api/analytics/commerce/admin/vat-summary", {
        params: normalized,
      });
      return (res.data.data ?? res.data) as VatSummary;
    },
    enabled: hasToken && !!normalized.from && !!normalized.to,
  });
}

/** Current-state snapshot — deliberately not scoped to a date range. */
export function useAccountsReceivable(
  params: { storeId?: string | null; limit?: number },
  session?: { backendTokens?: { accessToken?: string } } | null,
) {
  const axios = useAxiosAuth();
  const hasToken = Boolean(session?.backendTokens?.accessToken);

  const normalized = {
    storeId: params.storeId ?? undefined,
    limit: params.limit ?? 100,
  };

  return useQuery<AccountsReceivable>({
    queryKey: ["analytics-commerce-accounts-receivable", normalized],
    queryFn: async () => {
      const res = await axios.get(
        "/api/analytics/commerce/admin/accounts-receivable",
        { params: normalized },
      );
      return (res.data.data ?? res.data) as AccountsReceivable;
    },
    enabled: hasToken,
  });
}
