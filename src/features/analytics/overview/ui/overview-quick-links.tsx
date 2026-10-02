"use client";

import Link from "next/link";
import {
  FileText,
  PauseCircle,
  ShoppingBag,
  Truck,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/shared/ui/button";
import { cn } from "@/lib/utils";

type Item = {
  href: string;
  label: string;
  count: number;
  icon: LucideIcon;
};

function QuickLink({ item }: { item: Item }) {
  const waiting = item.count > 0;
  const Icon = item.icon;

  return (
    <Button
      asChild
      variant="outline"
      className={cn(
        "h-9 w-full justify-start gap-2 rounded-full px-3.5 text-[13px] font-medium sm:w-auto",
        !waiting && "text-muted-foreground",
      )}
    >
      {/* A plain icon and a plain count: the tinted icon circle and the
          filled blue badge put two more coloured shapes in every pill. */}
      <Link href={item.href}>
        <Icon aria-hidden className="size-4 text-muted-foreground" />
        {item.label}
        {waiting && (
          <span className="ml-auto font-semibold tabular-nums text-foreground sm:ml-0">
            {item.count}
          </span>
        )}
      </Link>
    </Button>
  );
}

/**
 * What's waiting on the merchant — orders, holds, dispatches, quotes — as
 * a centred row of rounded links under Ask Zuri, echoing its rounded
 * input. Anything with a count shows it in dark text; empty ones stay
 * grey, so the eye goes to what actually needs doing. Counts come from
 * useHomeSummary (GET /api/dashboard/home-summary).
 */
export function OverviewQuickLinks({
  recentOrdersCount,
  dispatchRequestsCount,
  showDispatchRequests,
  ordersOnHoldCount,
  newQuotesCount,
}: {
  recentOrdersCount: number;
  dispatchRequestsCount: number;
  /** Dispatches is an Enterprise-only feature — the link would otherwise
   * take a self-serve merchant straight to a locked page. */
  showDispatchRequests: boolean;
  ordersOnHoldCount: number;
  newQuotesCount: number;
}) {
  const items: Item[] = [
    {
      href: "/analytics/pages?tab=recent-orders",
      label: "Recent orders",
      count: recentOrdersCount,
      icon: ShoppingBag,
    },
    {
      href: "/sales/orders",
      label: "Orders on hold",
      count: ordersOnHoldCount,
      icon: PauseCircle,
    },
    ...(showDispatchRequests
      ? [
          {
            href: "/inventory/dispatches",
            label: "Dispatch requests",
            count: dispatchRequestsCount,
            icon: Truck,
          },
        ]
      : []),
    {
      href: "/sales/rfqs",
      label: "New quotes",
      count: newQuotesCount,
      icon: FileText,
    },
  ];

  return (
    // A full-width column on phones, a centred wrapping row from sm up.
    <nav
      aria-label="Needs your attention"
      className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-center"
    >
      {items.map((item) => (
        <QuickLink key={item.href} item={item} />
      ))}
    </nav>
  );
}
