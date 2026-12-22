"use client";

import { ShoppingBag } from "lucide-react";
import Link from "next/link";
import { formatOrderDate } from "@/features/orders/lib/order-date";
import Image from "next/image";
import { Skeleton } from "@/shared/ui/skeleton";
import { AnalyticsPanel, PanelEmpty } from "./analytics-panel";
import { useFormatMoney } from "@/shared/utils/format-money";
import type { RecentOrderRow } from "../../overview/types/commerce-analytics.type";

// Status as a small dot and a word, not a filled pill per row: a list of
// five orders in blue, yellow and grey pills was the loudest thing on
// the page. Only Pending gets colour, since it's the one to act on.
function StatusBadge({ status }: { status: string }) {
  const s = (status ?? "").toLowerCase();
  const label =
    s === "paid" || s === "completed"
      ? "Paid"
      : s === "fulfilled"
        ? "Fulfilled"
        : s === "cancelled" || s === "canceled"
          ? "Cancelled"
          : s === "pending_payment" || s === "pending"
            ? "Pending"
            : status.replace(/_/g, " ");
  const pending = label === "Pending";
  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
      <span
        className={
          pending
            ? "size-1.5 rounded-full bg-amber-500"
            : "size-1.5 rounded-full bg-foreground/30"
        }
      />
      {label}
    </span>
  );
}

function fmtWhen(row: RecentOrderRow) {
  const iso = row.paidAt ?? row.createdAt;
  return formatOrderDate(iso);
}

export function RecentOrdersCard({
  rows,
  isLoading,
}: {
  rows: RecentOrderRow[] | null | undefined;
  isLoading?: boolean;
}) {
  const { money } = useFormatMoney();

  const data = rows ?? [];

  return (
    <AnalyticsPanel
      title="Recent orders"
      action={{
        href: { pathname: "/analytics/pages", query: { tab: "recent-orders" } },
      }}
      className="h-full"
    >
      {isLoading ? (
        <div className="py-2">
          <Skeleton className="h-64 w-full rounded-lg" />
        </div>
      ) : !data.length ? (
        <PanelEmpty icon={<ShoppingBag />}>
          No orders in this period yet.
        </PanelEmpty>
      ) : (
        <div className="divide-y">
          {data.map((o) => {
            const items = o.itemsPreview ?? [];

            return (
              <div
                key={o.id}
                className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 py-3 text-sm sm:grid-cols-[minmax(0,1fr)_80px_140px] sm:gap-6"
              >
                {/* LEFT: order + items */}
                <div className="min-w-0">
                  <div className="flex items-center gap-3">
                    <Link
                      href={`/sales/orders/${o.id}`}
                      className="text-xs font-semibold text-foreground hover:underline"
                    >
                      {o.orderNumber}
                    </Link>
                  </div>

                  <div className="mt-2 flex items-center gap-2">
                    {items.length ? (
                      <>
                        <div className="flex -space-x-2">
                          {items.slice(0, 3).map((it, idx) => (
                            <div
                              key={`${it.imageUrl ?? "img"}-${idx}`}
                              className="h-7 w-7 overflow-hidden rounded-full border bg-muted"
                              title={it.productName ?? undefined}
                            >
                              {it.imageUrl ? (
                                <Image
                                  src={it.imageUrl}
                                  alt={it.productName ?? "Product"}
                                  className="h-full w-full object-cover"
                                  width={28}
                                  height={28}
                                />
                              ) : null}
                            </div>
                          ))}
                        </div>

                        <div className="min-w-0">
                          <div className="truncate text-xs font-semibold">
                            {items[0]?.productName ?? "Item"}
                            {items.length > 1 ? (
                              <span className="text-muted-foreground">
                                {" "}
                                +{items.length - 1} more
                              </span>
                            ) : null}
                          </div>
                          <div className="truncate text-xs text-muted-foreground">
                            {items[0]?.category ?? "—"}
                          </div>
                        </div>
                      </>
                    ) : (
                      <div className="text-xs text-muted-foreground">—</div>
                    )}
                  </div>
                </div>

                {/* MIDDLE: status. Hidden on phones, where three fixed
                    columns squeezed the product name to a letter. */}
                <div className="hidden sm:flex">
                  <StatusBadge status={o.status} />
                </div>

                {/* RIGHT: total + when */}
                <div className="text-right">
                  <div className="text-xs font-semibold">
                    {money(o.totalMinor ?? 0, o.currency)}
                  </div>
                  <div className="text-[11px] text-muted-foreground">
                    {fmtWhen(o)}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </AnalyticsPanel>
  );
}
