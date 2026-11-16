import type { AxiosInstance } from "axios";

/**
 * Lookups the tours run when they start, through the ordinary admin API.
 * Visitors can change anything before the night's rebuild, so each looks
 * for the named record first and then for any other in the same state:
 * the demo setup makes spares (backend demo-history tourStories).
 */

export type OrderRow = {
  id: string;
  orderNumber?: string | null;
  customerName?: string | null;
};

/** The newest order matching these filters, named first when a name is given. */
export async function findOrder(
  api: AxiosInstance,
  storeId: string,
  filters: { status: string; channel: string },
  name: string,
): Promise<OrderRow | null> {
  for (const search of [name, undefined]) {
    const res = await api.get("/api/orders", {
      params: { storeId, ...filters, search, limit: 1, offset: 0 },
    });
    const row = (res.data?.data?.rows ?? [])[0] as OrderRow | undefined;
    if (row) return row;
  }
  return null;
}

export const firstName = (name?: string | null) =>
  name?.trim().split(/\s+/)[0] || null;

/** A product's id, by its name. */
export async function findProduct(
  api: AxiosInstance,
  storeId: string,
  name: string,
): Promise<string | null> {
  const res = await api.get("/api/catalog/products/admin", {
    params: { storeId, search: name, limit: 1, offset: 0 },
  });
  const payload = res.data?.data ?? res.data;
  return ((payload?.items ?? [])[0]?.id as string | undefined) ?? null;
}

type DealSales = {
  quotes: { id: string; status: string; archivedAt: string | null }[];
  invoices: { id: string; status: string; balanceMinor: number }[];
};

/** A deal on the Follow-ups board by its title, with its quotes and invoices. */
export async function findDeal(
  api: AxiosInstance,
  storeId: string,
  title: string,
): Promise<{ id: string; sales: DealSales } | null> {
  const res = await api.get("/api/deals/list", {
    params: { storeId, q: title },
  });
  const deal = ((res.data?.data?.deals ?? []) as { id: string }[])[0];
  if (!deal) return null;
  const detail = await api.get(`/api/deals/${deal.id}`);
  const sales = detail.data?.data?.sales as DealSales | undefined;
  return { id: deal.id, sales: sales ?? { quotes: [], invoices: [] } };
}

type CartRow = {
  id: string;
  customerFirstName?: string | null;
  customerLastName?: string | null;
};

/** An abandoned cart, the named shopper's first. */
export async function findAbandonedCart(
  api: AxiosInstance,
  storeId: string,
  name: string,
): Promise<CartRow | null> {
  const res = await api.get("/api/admin/abandoned-carts", {
    params: { storeId, limit: 50, offset: 0 },
  });
  const rows = (res.data?.data ?? []) as CartRow[];
  return (
    rows.find((r) => r.customerFirstName === name) ??
    rows.find((r) => r.customerFirstName) ??
    null
  );
}
