"use client";

import { useQuery } from "@tanstack/react-query";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import type { POSTax } from "../types/pos.type";

/**
 * The real tax the till will actually apply for this store — store-
 * specific, falling back to the company default (GET /orders/pos-tax,
 * mirroring the same lookup POSService.checkout itself uses to tax the
 * invoice) — replacing a hardcoded 7.5% VAT guess that had no relation
 * to what a merchant had actually configured in Tax Settings, or
 * whether tax even applies to POS for their store at all.
 */
export function usePOSTax(storeId: string | null) {
  const axios = useAxiosAuth();

  const query = useQuery<POSTax | null>({
    queryKey: ["pos", "tax", storeId],
    enabled: !!storeId,
    queryFn: async () => {
      const res = await axios.get("/api/orders/pos-tax", {
        params: { storeId },
      });
      // The body is { status, data }, and data is null when no tax
      // applies to the till. `res.data?.data ?? res.data` fell back to
      // the envelope itself then, which the till read as a tax with no
      // name or rate: "Apply (NaN%)".
      const body = res.data;
      const tax =
        body && typeof body === "object" && "data" in body ? body.data : body;
      return tax && typeof tax.rateBps === "number" ? (tax as POSTax) : null;
    },
    staleTime: 60_000,
  });

  return {
    ...query,
    tax: query.data ?? null,
    rate: query.data ? query.data.rateBps / 10000 : 0,
  };
}
