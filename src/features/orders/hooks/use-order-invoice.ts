"use client";

import { useQuery } from "@tanstack/react-query";
import type { Session } from "next-auth";
import type { AxiosInstance } from "axios";
import type {
  Invoice,
  InvoiceWithLines,
} from "@/features/billing/invoices/types/invoice.type";

/** The invoice, plus whether it's kept in Zoho (whose payments are
 * recorded there, not here). */
export type OrderInvoice = Invoice & { zohoOrganizationId?: string | null };

/**
 * An order's current invoice (its newest that isn't void): on
 * Enterprise, payments are recorded against it, from the order page too.
 * Kept under the order's key, so anything that refreshes the order
 * refreshes this.
 */
export function useOrderInvoice(
  orderId: string,
  session: Session | null,
  axios: AxiosInstance,
  enabled: boolean,
) {
  return useQuery({
    queryKey: ["orders", orderId, "invoice"],
    enabled: enabled && !!session?.backendTokens?.accessToken,
    queryFn: async (): Promise<OrderInvoice | null> => {
      const list = await axios.get("/api/invoices", {
        // The order's invoice, not its credit notes (returns, refunds).
        params: { orderId, type: "invoice", limit: 10, offset: 0 },
      });
      const rows: { id: string; status: string; createdAt?: string }[] =
        list.data?.data?.rows ?? [];
      const current = rows.find((r) => r.status !== "void");
      if (!current) return null;
      const res = await axios.get(`/api/invoices/${current.id}`);
      return ((res.data.data as InvoiceWithLines)?.invoice ??
        null) as OrderInvoice | null;
    },
  });
}
