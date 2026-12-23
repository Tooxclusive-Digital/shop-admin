"use client";

import Link from "next/link";
import { useSession } from "next-auth/react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { cn } from "@/lib/utils";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { useGetOrders } from "@/features/orders/hooks/use-orders";
import { ChannelBadge } from "@/features/orders/ui/order-channel-badge";
import { orderCustomerName } from "@/features/orders/lib/order-customer";
import { formatOrderDate } from "@/features/orders/lib/order-date";
import {
  getOrderStatusLabel,
  getOrderStatusVariant,
} from "@/shared/lib/status-variants";
import { Badge } from "@/shared/ui/badge";
import { Skeleton } from "@/shared/ui/skeleton";
import { useFormatMoney } from "@/shared/utils/format-money";

const PARAMS = { limit: 5, offset: 0 };

/** The five newest orders, each one a way into its page. */
export function LatestOrders() {
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const { activeStoreId } = useStoreScope();
  const { money } = useFormatMoney();
  const { data, isLoading } = useGetOrders(session, axios, {
    ...PARAMS,
    storeId: activeStoreId,
  });

  return (
    // The page's own colour, so it can't be seen but the holiday snow passes
    // behind it instead of between the rows' words.
    <section aria-labelledby="latest-orders" className="bg-card">
      <header className="flex items-baseline justify-between border-b pb-3">
        <h2 id="latest-orders" className="text-base font-semibold">
          Latest orders
        </h2>
        <Link
          href="/sales/orders"
          className="text-[13px] font-medium text-muted-foreground hover:text-foreground"
        >
          View all
        </Link>
      </header>

      {isLoading ? (
        <Skeleton className="mt-3 h-72 w-full rounded-lg" />
      ) : (
        <ul className="divide-y">
          {(data?.rows ?? []).map((order) => {
            const name = orderCustomerName(order);
            return (
              <li key={order.id}>
                <Link
                  href={`/sales/orders/${order.id}`}
                  className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 py-3 hover:bg-muted/50 sm:grid-cols-[minmax(0,1fr)_120px_110px_100px]"
                >
                  <span className="min-w-0">
                    <span
                      className={cn(
                        "block truncate text-sm font-medium",
                        !name && "text-muted-foreground",
                      )}
                    >
                      {name ?? "No customer"}
                    </span>
                    <span className="block truncate text-[13px] text-muted-foreground">
                      {order.orderNumber} · {formatOrderDate(order.createdAt)}
                    </span>
                  </span>
                  <ChannelBadge
                    channel={order.channel}
                    className="hidden sm:inline-flex"
                  />
                  <span className="hidden sm:block">
                    <Badge variant={getOrderStatusVariant(order.status)}>
                      {getOrderStatusLabel(order.status)}
                    </Badge>
                  </span>
                  <span className="text-right text-sm font-semibold tabular-nums">
                    {money(order.total ?? "0", order.currency)}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
