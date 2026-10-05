import { useQuery } from "@tanstack/react-query";
import type { AxiosInstance } from "axios";
import type { Session } from "next-auth";
import type {
  AdminCustomerRow,
  CustomerDetail,
} from "../types/admin-customer.type";

export type AdminCustomersQuery = {
  search?: string;
  limit?: number;
  offset?: number;
  includeInactive?: boolean;
  storeId?: string | null;

  includeSubscribers?: boolean;
  marketingStatus?: "subscribed" | "unsubscribed" | "pending";
  onlyInactive?: boolean;
};

function toQueryString(q?: AdminCustomersQuery) {
  const sp = new URLSearchParams();
  if (!q) return "";

  if (q.search) sp.set("search", q.search);

  if (typeof q.includeInactive === "boolean") {
    sp.set("includeInactive", String(q.includeInactive));
  }

  if (typeof q.includeSubscribers === "boolean") {
    sp.set("includeSubscribers", String(q.includeSubscribers));
  }

  if (q.marketingStatus) {
    sp.set("marketingStatus", q.marketingStatus);
  }

  if (q.onlyInactive) {
    sp.set("onlyInactive", "true");
  }

  sp.set("limit", String(q.limit ?? 50));
  sp.set("offset", String(q.offset ?? 0));

  // ✅ store scoped
  if (q.storeId) {
    sp.set("storeId", q.storeId);
  }

  const qs = sp.toString();
  return qs ? `?${qs}` : "";
}

export function useAdminCustomers(
  query: AdminCustomersQuery,
  session: Session | null,
  axios: AxiosInstance,
) {
  const token = session?.backendTokens?.accessToken;

  return useQuery({
    queryKey: ["admin", "customers", query.storeId, query],
    enabled: !!token && !!query.storeId, // ✅ only fetch when storeId exists
    // Keep the previous page's rows while the next page loads so the
    // table doesn't flash empty on page changes.
    placeholderData: (prev) => prev,
    queryFn: async (): Promise<{ rows: AdminCustomerRow[]; count: number }> => {
      const res = await axios.get(
        `/api/admin/customers${toQueryString(query)}`,
      );
      const raw = res.data.data;
      // Backward compatible with the old bare-array shape.
      if (Array.isArray(raw)) return { rows: raw, count: raw.length };
      return {
        rows: (raw?.rows ?? []) as AdminCustomerRow[],
        count: Number(raw?.count ?? 0),
      };
    },
  });
}

export function useAdminCustomerCounts(
  params: { storeId?: string | null; search?: string; includeInactive?: boolean },
  session: Session | null,
  axios: AxiosInstance,
) {
  const token = session?.backendTokens?.accessToken;

  const query = useQuery({
    queryKey: ["admin", "customers", "status-counts", params],
    enabled: !!token && !!params.storeId,
    staleTime: 10_000,
    queryFn: async (): Promise<{
      all: number;
      customers: number;
      subscribers: number;
      subscribed: number;
      inactive: number;
    }> => {
      const sp = new URLSearchParams();
      if (params.storeId) sp.set("storeId", params.storeId);
      if (params.search) sp.set("search", params.search);
      if (params.includeInactive) sp.set("includeInactive", "true");
      const res = await axios.get(
        `/api/admin/customers/status-counts?${sp.toString()}`,
      );
      return res.data.data ?? res.data;
    },
  });

  return {
    all: query.data?.all ?? 0,
    subscribed: query.data?.subscribed ?? 0,
    inactive: query.data?.inactive ?? 0,
  };
}

export function useAdminCustomerDetail(
  customerId: string | null,
  session: Session | null,
  axios: AxiosInstance,
) {
  const token = session?.backendTokens?.accessToken;

  return useQuery({
    queryKey: ["customers", "detail", customerId],
    enabled: !!customerId && !!token,
    queryFn: async () => {
      const res = await axios.get(`/api/admin/customers/${customerId}`);
      const raw = res.data.data as CustomerDetail & { lastLoginAt?: string | null };
      // The endpoint sends billingEmail / loginEmail and lastLoginAt, never
      // `email` or `lastLogin`, so the page showed no email and no last login.
      return {
        ...raw,
        email: raw.billingEmail ?? raw.loginEmail ?? "",
        lastLogin: raw.lastLoginAt ?? null,
      } as CustomerDetail;
    },
  });
}

export function useAdminCustomersOnly(
  query: AdminCustomersQuery,
  session: Session | null,
  axios: AxiosInstance,
) {
  const token = session?.backendTokens?.accessToken;

  return useQuery({
    queryKey: ["admin", "customers-only", query.storeId, query],
    enabled: !!token && !!query.storeId, // ✅ enforce store scope
    queryFn: async (): Promise<AdminCustomerRow[]> => {
      const res = await axios.get(
        `/api/admin/customers/only${toQueryString(query)}`,
      );
      const rows = (res.data.data ?? []) as Array<
        AdminCustomerRow & { billingEmail?: string; loginEmail?: string }
      >;
      // The /only endpoint's raw response has billingEmail/loginEmail,
      // never a plain `email` field — AdminCustomerRow.email is typed as
      // always present, so normalize here (same fallback already used in
      // admin-customers-client.tsx for the main customers list) rather
      // than leaving every consumer to rediscover this mismatch.
      return rows.map((r) => ({
        ...r,
        email: r.email ?? r.billingEmail ?? r.loginEmail ?? "",
      }));
    },
  });
}
