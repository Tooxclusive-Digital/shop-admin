"use client";

import Link from "next/link";
import { EDGE } from "@/shared/config/section-edges";
import { format } from "date-fns";
import { H3 } from "@/shared/ui/typography";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import {
  getReturnStatusLabel,
  getReturnStatusVariant,
} from "@/shared/lib/status-variants";
import type { Return } from "../types/return.type";

/**
 * Sidebar card listing this order's returns — self-hides when there are
 * none, same convention as OrderPaymentsCard. A requested/open return
 * links to its own process page (a full page, not a sheet — processing
 * a return has real breadth: disposition/resolution/exchange per line).
 *
 * Takes `returns` as a prop rather than fetching its own copy — order-
 * details-client.tsx already needs the list to decide whether the
 * Return/Refund actions should still be offered while one is open, so
 * one fetch feeds both instead of two independent queries on the same
 * key.
 */
export function OrderReturnsCard({
  orderId,
  returns,
}: {
  orderId: string;
  returns: Return[];
}) {
  if (returns.length === 0) return null;

  return (
    <div className={`border rounded-lg p-2 ${EDGE.stock}`}>
      <H3 className="text-base mb-2 px-4">Returns</H3>

      <div className="space-y-2 p-3">
        {returns.map((ret) => {
          const isProcessable =
            ret.status === "requested" || ret.status === "open";
          const itemCount = ret.items?.length ?? 0;

          return (
            <div
              key={ret.id}
              className="flex items-center justify-between gap-3 rounded-lg border p-3"
            >
              <div className="min-w-0">
                <span className="text-xs text-muted-foreground">
                  {itemCount} line{itemCount !== 1 ? "s" : ""}
                </span>
                {ret.reason && (
                  <p className="mt-1 text-xs text-muted-foreground truncate">
                    {ret.reason}
                  </p>
                )}
                <p className="mt-1 text-xs text-muted-foreground">
                  {ret.createdAt
                    ? format(new Date(ret.createdAt), "dd MMM yyyy")
                    : "—"}
                </p>
              </div>

              {/* Status sits right next to Process — the two are one
                  unit ("this needs action, click here"), not a badge
                  up top and a button off on its own across the row. */}
              <div className="flex shrink-0 items-center gap-2">
                <Badge variant={getReturnStatusVariant(ret.status)}>
                  {getReturnStatusLabel(ret.status)}
                </Badge>
                {isProcessable && (
                  <Button size="sm" variant="outline" asChild>
                    <Link href={`/sales/orders/${orderId}/returns/${ret.id}`}>
                      Process
                    </Link>
                  </Button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
