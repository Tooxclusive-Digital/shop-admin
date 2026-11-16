import type { AxiosInstance } from "axios";

/**
 * Lookups the tours run when they start, through the ordinary admin API,
 * on the merchant's own store. Each finds the newest record in the state a
 * step wants, or null when there isn't one, which skips that step: a new
 * store with no orders yet still gets the steps that need none.
 *
 * A lookup that fails (no permission, a plugin off) counts as not found.
 */

export type OrderRow = {
  id: string;
  orderNumber?: string | null;
  customerName?: string | null;
};

const quietly = async <T>(lookup: () => Promise<T | null>) => {
  try {
    return await lookup();
  } catch {
    return null;
  }
};

/** The newest order matching these filters. */
export function findOrder(
  api: AxiosInstance,
  storeId: string,
  filters: { status?: string; channel?: string } = {},
): Promise<OrderRow | null> {
  return quietly(async () => {
    const res = await api.get("/api/orders", {
      params: { storeId, ...filters, limit: 1, offset: 0 },
    });
    return ((res.data?.data?.rows ?? [])[0] as OrderRow | undefined) ?? null;
  });
}

export const firstName = (name?: string | null) =>
  name?.trim().split(/\s+/)[0] || null;

/** The newest product's id. */
export function findProduct(
  api: AxiosInstance,
  storeId: string,
): Promise<string | null> {
  return quietly(async () => {
    const res = await api.get("/api/catalog/products/admin", {
      params: { storeId, limit: 1, offset: 0 },
    });
    const payload = res.data?.data ?? res.data;
    return ((payload?.items ?? [])[0]?.id as string | undefined) ?? null;
  });
}

/** The newest invoice in a state, or the one made for an order. */
export function findInvoice(
  api: AxiosInstance,
  params: { storeId?: string; status?: string; orderId?: string },
): Promise<string | null> {
  return quietly(async () => {
    const res = await api.get("/api/invoices", {
      params: { ...params, limit: 5, offset: 0 },
    });
    const rows: { id: string; status: string }[] = res.data?.data?.rows ?? [];
    return rows.find((r) => r.status !== "void")?.id ?? null;
  });
}

/** The newest quote still waiting for an answer. */
export function findOpenQuote(
  api: AxiosInstance,
  storeId: string,
): Promise<string | null> {
  return quietly(async () => {
    for (const status of ["in_progress", "new"]) {
      const res = await api.get("/api/quotes", {
        params: { storeId, status, limit: 1, offset: 0 },
      });
      const data = res.data?.data;
      const rows = (Array.isArray(data) ? data : (data?.rows ?? [])) as {
        id: string;
      }[];
      if (rows[0]) return rows[0].id;
    }
    return null;
  });
}

/** The newest deal on the board that isn't archived. */
export function findDeal(
  api: AxiosInstance,
  storeId: string,
): Promise<{ id: string; title: string } | null> {
  return quietly(async () => {
    const res = await api.get("/api/deals/list", { params: { storeId } });
    const deals = (res.data?.data?.deals ?? []) as {
      id: string;
      title: string;
      archivedAt?: string | null;
    }[];
    const deal = deals.find((d) => !d.archivedAt);
    return deal ? { id: deal.id, title: deal.title } : null;
  });
}

type CartRow = {
  id: string;
  customerFirstName?: string | null;
  customerLastName?: string | null;
};

/** An abandoned cart with a shopper's name to show. */
export function findAbandonedCart(
  api: AxiosInstance,
  storeId: string,
): Promise<CartRow | null> {
  return quietly(async () => {
    const res = await api.get("/api/admin/abandoned-carts", {
      params: { storeId, limit: 50, offset: 0 },
    });
    const rows = (res.data?.data ?? []) as CartRow[];
    return rows.find((r) => r.customerFirstName) ?? null;
  });
}
