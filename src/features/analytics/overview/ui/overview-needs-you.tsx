"use client";

import Link from "next/link";
import { cn } from "@/lib/utils";
import {
  CalendarCheck,
  FileText,
  PackageCheck,
  PauseCircle,
  Truck,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/shared/ui/button";
import { Skeleton } from "@/shared/ui/skeleton";

export type NeedsYouRow =
  "onHold" | "toFulfil" | "followUps" | "dispatch" | "quotes";

const ROWS: {
  key: NeedsYouRow;
  title: string;
  hint: string;
  href: string;
  icon: LucideIcon;
  /** The icon's colour, by what's waiting: money, stock, people, papers. */
  tone: string;
}[] = [
  {
    key: "onHold",
    title: "Orders on hold",
    hint: "Waiting for payment",
    href: "/sales/orders?status=on_hold",
    icon: PauseCircle,
    tone: "text-amber-600 dark:text-amber-400",
  },
  {
    key: "toFulfil",
    title: "Orders to fulfil",
    hint: "Paid, waiting to go out",
    href: "/sales/orders?status=paid",
    icon: PackageCheck,
    tone: "text-emerald-600 dark:text-emerald-400",
  },
  {
    key: "followUps",
    title: "Follow-ups due",
    hint: "Due today or overdue",
    href: "/sales/follow-ups",
    icon: CalendarCheck,
    tone: "text-violet-600 dark:text-violet-400",
  },
  {
    key: "dispatch",
    title: "Dispatch requests",
    hint: "Waiting to be sent",
    href: "/inventory/dispatches?status=pending",
    icon: Truck,
    tone: "text-teal-600 dark:text-teal-400",
  },
  {
    key: "quotes",
    title: "New quotes",
    hint: "Not picked up yet",
    href: "/sales/rfqs?status=new",
    icon: FileText,
    tone: "text-sky-600 dark:text-sky-400",
  },
];

/**
 * What each role is expected to deal with. A role not listed here (Owner,
 * Manager, Accountant, or one a merchant made) sees everything it can open.
 */
const ROWS_BY_ROLE: Record<string, NeedsYouRow[]> = {
  sales: ["onHold", "followUps", "quotes"],
  sales_lead: ["onHold", "followUps", "quotes"],
  staff: ["onHold"],
  support: ["onHold"],
  warehouse_staff: ["dispatch"],
  inventory_manager: ["toFulfil", "dispatch"],
  marketing: [],
};

/**
 * What's waiting on this person, as one compact row of pills under "Ask
 * your AI Assistant". Only rows with something in them appear, and they
 * count everything outstanding rather than following the date range: an
 * order on hold still needs chasing after it falls out of the last 30 days.
 */
export function OverviewNeedsYou({
  role,
  available,
  counts,
  isLoading,
}: {
  role?: string;
  /** The rows this person can open, on this store and plan. */
  available: Record<NeedsYouRow, boolean>;
  counts: Record<NeedsYouRow, number>;
  isLoading?: boolean;
}) {
  const forRole = (role && ROWS_BY_ROLE[role]) || ROWS.map((row) => row.key);
  const rows = ROWS.filter(
    (row) => forRole.includes(row.key) && available[row.key],
  );

  // Nothing here is theirs to do, so "nothing is waiting" would be noise.
  if (!rows.length) return null;

  if (isLoading) {
    return <Skeleton className="mx-auto h-9 w-full max-w-md rounded-full" />;
  }

  const waiting = rows.filter((row) => counts[row.key] > 0);

  if (!waiting.length) {
    return (
      <p className="text-center text-sm text-muted-foreground">
        Nothing is waiting on you.
      </p>
    );
  }

  return (
    // A full-width column on phones, a centred wrapping row from sm up.
    <nav
      aria-label="Needs you"
      className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-center"
    >
      {waiting.map((row) => {
        const Icon = row.icon;
        const count = counts[row.key];
        return (
          <Button
            key={row.key}
            asChild
            variant="outline"
            className="h-9 w-full justify-start gap-2 rounded-full px-3.5 text-[14px] font-medium sm:w-auto"
          >
            <Link href={row.href} title={row.hint}>
              <Icon aria-hidden className={cn("size-4", row.tone)} />
              {row.title}
              <span className="ml-auto font-semibold tabular-nums text-foreground sm:ml-1">
                {count > 99 ? "99+" : count}
              </span>
            </Link>
          </Button>
        );
      })}
    </nav>
  );
}
