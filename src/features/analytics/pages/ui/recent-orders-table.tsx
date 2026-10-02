"use client";

import { ShoppingBag } from "lucide-react";
import { useMemo, useState } from "react";
import type { DateRange } from "react-day-picker";
import { DataTable } from "@/shared/ui/data-table";
import { recentOrdersColumns } from "./recent-orders-columns";
import { useCommerceRecentOrders } from "../../overview/hooks/use-commerce-overview";
import { Preset, usePresetRange } from "../../core/hooks/use-preset-range";
import { useSession } from "next-auth/react";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import PageHeader from "@/shared/ui/page-header";
import { usePersistedState } from "@/shared/hooks/use-persisted-state";
import { useFormatMoney } from "@/shared/utils/format-money";
import {
  OverviewDateRangePicker,
  OverviewPresetDropdown,
} from "@/shared/ui/overview-date-range-picker";
import { ORDER_STATUS_LABEL } from "@/shared/lib/status-variants";

import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/shared/ui/select";
import Loading from "@/shared/ui/loading";
import { RecentOrdersMobileRow } from "./recent-orders-mobile-row";
import { useRouter } from "next/navigation";

const CHANNEL_LABEL: Record<string, string> = {
  online: "Online",
  manual: "Manual",
  pos: "POS",
  whatsapp: "WhatsApp",
};

export function RecentOrdersTable() {
  const { data: session } = useSession();
  const { activeStoreId } = useStoreScope();
  const { money } = useFormatMoney();
  const columns = useMemo(() => recentOrdersColumns(money), [money]);
  const router = useRouter();

  const [preset, setPreset] = usePersistedState<Preset>(
    "commerce:recent-orders:preset",
    "7d",
  );
  const [customRange, setCustomRange] = useState<DateRange | undefined>();
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [status, setStatus] = useState<string>("all");
  const [channel, setChannel] = useState<string>("all");

  const range = usePresetRange(preset, {
    from: customRange?.from,
    to: customRange?.to,
  });
  const resolvedRange: DateRange = {
    from: range.displayFrom ? new Date(range.displayFrom) : undefined,
    to: range.displayTo ? new Date(range.displayTo) : undefined,
  };

  const { data, isLoading } = useCommerceRecentOrders(
    {
      ...range,
      // High ceiling rather than a true "no limit" — the query joins item
      // previews per order, so an actually-unbounded fetch on a wide date
      // range would be a real performance risk. DataTable's own pagination
      // (50/100/150 per page) handles browsing beyond what fits on screen.
      limit: 1000,
      orderBy: "paidAt",
      includeUnpaid: true,
      storeId: activeStoreId,
      status: status === "all" ? undefined : status,
      channel: channel === "all" ? undefined : channel,
    },
    session,
  );

  if (isLoading) return <Loading />;

  return (
    <div className="space-y-4">
      <PageHeader
        title="Recent Orders"
        description="Latest orders placed in your store"
        tooltip="The latest orders from every channel. Filter by status or channel to narrow the list."
      >
        <div className="flex flex-wrap items-center gap-2">
          <Select value={status} onValueChange={setStatus}>
            <SelectTrigger className="w-36 rounded-lg" aria-label="Status">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent align="end" className="rounded-xl">
              <SelectItem value="all">All statuses</SelectItem>
              {Object.entries(ORDER_STATUS_LABEL).map(([value, label]) => (
                <SelectItem key={value} value={value}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={channel} onValueChange={setChannel}>
            <SelectTrigger className="w-32 rounded-lg" aria-label="Channel">
              <SelectValue placeholder="Channel" />
            </SelectTrigger>
            <SelectContent align="end" className="rounded-xl">
              <SelectItem value="all">All channels</SelectItem>
              {Object.entries(CHANNEL_LABEL).map(([value, label]) => (
                <SelectItem key={value} value={value}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <OverviewPresetDropdown
            preset={preset}
            onPresetChange={setPreset}
            onRequestCalendar={() => setCalendarOpen(true)}
          />
          <OverviewDateRangePicker
            preset={preset}
            onPresetChange={setPreset}
            customRange={customRange}
            onCustomRangeChange={setCustomRange}
            resolvedRange={resolvedRange}
            open={calendarOpen}
            onOpenChange={setCalendarOpen}
          />
        </div>
      </PageHeader>

      <DataTable
        columns={columns}
        data={data ?? []}
        filterKey="orderNumber"
        filterPlaceholder="Search by order #…"
        disableRowSelection
        mobileRow={RecentOrdersMobileRow}
        onRowClick={(o) => router.push(`/sales/orders/${o.id}`)}
        emptyState={{
          icon: <ShoppingBag />,
          title: "No orders in this range",
          description: "Try a wider date range once you have more orders.",
        }}
      />
    </div>
  );
}
