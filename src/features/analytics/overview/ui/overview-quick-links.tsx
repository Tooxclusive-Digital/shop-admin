"use client";

import Link from "next/link";
import {
  ChevronRight,
  FileText,
  PauseCircle,
  ShoppingBag,
  Truck,
  type LucideIcon,
} from "lucide-react";
import { Badge } from "@/shared/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/shared/ui/card";
import { Separator } from "@/shared/ui/separator";
import { cn } from "@/lib/utils";

type Item = {
  href: string;
  label: string;
  count: number;
  icon: LucideIcon;
};

function AttentionLink({ item }: { item: Item }) {
  const waiting = item.count > 0;
  const Icon = item.icon;

  return (
    <Link
      href={item.href}
      className="group flex min-w-0 items-center gap-3 bg-card px-4 py-3 outline-none transition-colors hover:bg-muted/50 focus-visible:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
    >
      <span
        className={cn(
          "flex size-8 shrink-0 items-center justify-center rounded-lg [&_svg]:size-4",
          waiting
            ? "bg-primary/10 text-primary"
            : "bg-muted text-muted-foreground",
        )}
      >
        <Icon aria-hidden />
      </span>
      <span
        className={cn(
          // Wraps rather than truncates when four share a row.
          "min-w-0 flex-1 text-[13px] leading-snug font-medium",
          !waiting && "text-muted-foreground",
        )}
      >
        {item.label}
      </span>
      {waiting ? (
        <Badge className="tabular-nums">{item.count}</Badge>
      ) : (
        <span className="text-[13px] text-muted-foreground">None</span>
      )}
      <ChevronRight
        aria-hidden
        className="size-4 shrink-0 text-muted-foreground/60 transition-transform group-hover:translate-x-0.5"
      />
    </Link>
  );
}

/**
 * What's waiting on the merchant — orders, holds, dispatches, quotes — as
 * one card of links rather than a row of floating pills. Anything with a
 * count gets the brand colour and a badge; empty items stay quiet, so the
 * eye goes to what actually needs doing. Counts come from useHomeSummary
 * (GET /api/dashboard/home-summary).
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

  const allClear = items.every((item) => !item.count);

  return (
    <Card className="@container/attention gap-0 overflow-hidden bg-card py-0">
      <CardHeader className="gap-1 px-4 py-3">
        <CardTitle className="text-sm">Needs your attention</CardTitle>
        {allClear && (
          <CardDescription className="text-[13px]">
            You&apos;re all caught up.
          </CardDescription>
        )}
      </CardHeader>
      <Separator />
      {/* Hairlines are the 1px gap showing the border colour behind the
          links. Sized by the card's own width, not the window's — the
          sidebar narrows in sales view. One per row on phones, two up in
          the middle, a single row only where every label still fits (four
          links need ~1,090px). With three, the last spans the two-up row
          so no grey hole is left. */}
      <CardContent
        className={cn(
          "grid gap-px bg-border p-0 @lg/attention:grid-cols-2",
          items.length === 3
            ? "@lg/attention:[&>*:last-child]:col-span-2 @3xl/attention:grid-cols-3 @3xl/attention:[&>*:last-child]:col-span-1"
            : "@[68rem]/attention:grid-cols-4",
        )}
      >
        {items.map((item) => (
          <AttentionLink key={item.href} item={item} />
        ))}
      </CardContent>
    </Card>
  );
}
