"use client";

import Link from "next/link";
import {
  CalendarCheck,
  FileText,
  PauseCircle,
  ShoppingBag,
  Truck,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/shared/ui/button";
import { cn } from "@/lib/utils";
import { useAuthPermissions } from "@/lib/auth/use-permissions";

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
  showFollowUps,
  followUpsDueCount,
}: {
  recentOrdersCount: number;
  dispatchRequestsCount: number;
  /** Dispatches is an Enterprise-only feature — the link would otherwise
   * take a self-serve merchant straight to a locked page. */
  showDispatchRequests: boolean;
  ordersOnHoldCount: number;
  newQuotesCount: number;
  /** Follow-ups is on for this company and this person can read deals. */
  showFollowUps: boolean;
  followUpsDueCount: number;
}) {
  const { permissions } = useAuthPermissions();
  const can = (key: string) => permissions.includes(key);

  // Only what this person can open: a link to a page they're refused is
  // worse than no link.
  const items: Item[] = [
    ...(can("orders.read")
      ? [
          {
            // The Recent orders tab lives in Analytics, which not every
            // role can open.
            href: can("analytics.read")
              ? "/analytics/pages?tab=recent-orders"
              : "/sales/orders",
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
        ]
      : []),
    ...(showFollowUps
      ? [
          {
            href: "/sales/follow-ups",
            label: "Follow-ups due",
            count: followUpsDueCount,
            icon: CalendarCheck,
          },
        ]
      : []),
    ...(showDispatchRequests && can("inventory.dispatches.read")
      ? [
          {
            href: "/inventory/dispatches",
            label: "Dispatch requests",
            count: dispatchRequestsCount,
            icon: Truck,
          },
        ]
      : []),
    ...(can("quotes.read")
      ? [
          {
            href: "/sales/rfqs",
            label: "New quotes",
            count: newQuotesCount,
            icon: FileText,
          },
        ]
      : []),
  ];

  if (!items.length) return null;

  return (
    // A full-width column on phones, a centred wrapping row from sm up.
    <nav
      aria-label="Needs your attention"
      className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-center"
    >
      {items.map((item) => (
        <QuickLink key={item.label} item={item} />
      ))}
    </nav>
  );
}
