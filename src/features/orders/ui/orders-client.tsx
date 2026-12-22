// features/orders/components/orders-client.tsx
"use client";

import { ShoppingBag, SlidersHorizontal, X } from "lucide-react";
import { useMemo, useState } from "react";
import type { PaginationState } from "@tanstack/react-table";
import { useDebounceValue } from "@/shared/hooks/use-debounce";
import { useRouter, useSearchParams } from "next/navigation";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import {
  ListLocationFilter,
  useListLocation,
} from "@/features/location-access/list-location-filter";
import PageHeader from "@/shared/ui/page-header";
import { Button } from "@/shared/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import Loading from "@/shared/ui/loading";
import { Tabs } from "@/shared/ui/tabs";
import type { ListOrdersParams } from "../types/order.type";
import { useGetOrders } from "../hooks/use-orders";
import { useOrderCountsForTabs } from "../hooks/use-order-counts";
import { ORDER_TAB_TO_STATUS, OrderTab } from "../constants/order-tabs";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { CreateManualOrderButton } from "./open-manual-orders-button";
import { DataTable } from "@/shared/ui/data-table";
import { orderColumns } from "./order-columns";
import { useFormatMoney } from "@/shared/utils/format-money";
import { OrdersMobileRow } from "./orders-mobile-row";
import { FilterChip, FilterChips } from "@/shared/ui/filter-chips";
import { useAuthPermissions } from "@/lib/auth/use-permissions";
import { useOrderPermissions } from "../hooks/use-order-permissions";
import { EmptyState } from "@/shared/ui/empty-state";
import { useAdminCustomerDetail } from "@/features/customers/hooks/use-admin-customers";
import { customerName } from "@/features/customers/lib/customer-name";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { CHANNEL_DISPLAY_OPTIONS } from "../config/channel-options";
import type { OrderChannel } from "../types/order.type";

const VALID_TABS: OrderTab[] = [
  "draft",
  "on_hold",
  "lay_buy",
  "awaiting_dispatch",
  "paid",
  "fulfilled",
  "refunded",
  "cancelled",
  "all",
];

function isValidTab(value: string | null): value is OrderTab {
  return VALID_TABS.includes(value as OrderTab);
}

export default function OrdersClient() {
  const { permissions, session, status: authStatus } = useAuthPermissions();
  const axios = useAxiosAuth();
  const { activeStoreId } = useStoreScope();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { canCreateManual } = useOrderPermissions(permissions);
  const { money } = useFormatMoney();

  // Read tab from URL, fall back to "all"
  const statusParam = searchParams.get("status");
  const tab: OrderTab = isValidTab(statusParam) ? statusParam : "all";

  const [search, setSearch] = useState("");
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 100,
  });
  const debouncedSearch = useDebounceValue(search, 400);

  const resetPage = () =>
    setPagination((p) => (p.pageIndex === 0 ? p : { ...p, pageIndex: 0 }));

  // Write tab back to URL
  const setTab = (value: OrderTab) => {
    resetPage();
    const params = new URLSearchParams(searchParams.toString());
    params.set("status", value);
    router.replace(`/sales/orders?${params.toString()}`);
  };

  // Read/write channel filter from URL, "all" means no channel filter
  const channelParam = searchParams.get("channel");
  const channel: OrderChannel | "all" = channelParam ?? "all";

  const setChannel = (value: string) => {
    resetPage();
    const params = new URLSearchParams(searchParams.toString());
    if (value === "all") {
      params.delete("channel");
    } else {
      params.set("channel", value);
    }
    router.replace(`/sales/orders?${params.toString()}`);
  };

  // One customer's orders: "View all" on a customer's page.
  const customerId = searchParams.get("customer") ?? undefined;
  const { data: filterCustomer } = useAdminCustomerDetail(
    customerId ?? null,
    session,
    axios,
  );
  const clearCustomer = () => {
    resetPage();
    const params = new URLSearchParams(searchParams.toString());
    params.delete("customer");
    router.replace(`/sales/orders?${params.toString()}`);
  };

  const loc = useListLocation();
  const changeLocation = (v: string) => {
    loc.setValue(v);
    resetPage();
  };

  const counts = useOrderCountsForTabs(
    session,
    axios,
    activeStoreId,
    loc.locationId,
    customerId,
  );

  // Server-driven: one page at a time; search runs on the backend
  // (order #, id, shipping address) so it covers every order, not just
  // the loaded page.
  const params = useMemo<ListOrdersParams>(
    () => ({
      limit: pagination.pageSize,
      offset: pagination.pageIndex * pagination.pageSize,
      search: debouncedSearch.trim() || undefined,
      status: ORDER_TAB_TO_STATUS[tab],
      channel: channel === "all" ? undefined : channel,
      storeId: activeStoreId,
      locationId: loc.locationId,
      customerId,
    }),
    [
      tab,
      channel,
      activeStoreId,
      loc.locationId,
      customerId,
      pagination,
      debouncedSearch,
    ],
  );

  const { data, isLoading } = useGetOrders(session, axios, params);

  if (authStatus === "loading" || counts.isLoading) return <Loading />;

  const rows = data?.rows ?? [];
  const totalCount = data?.count ?? 0;

  if (counts.all === 0 && !customerId) {
    return (
      <section className="w-full space-y-6">
        <PageHeader
          title="Orders"
          titleAddon={
            <ListLocationFilter
              value={loc.value}
              onChange={changeLocation}
              locations={loc.locations}
            />
          }
        >
          {canCreateManual && (
            <div data-tour="orders-create-manual">
              <CreateManualOrderButton />
            </div>
          )}
        </PageHeader>

        <EmptyState
          icon={<ShoppingBag />}
          title="No orders yet"
          description="Orders will appear here as soon as a customer checks out on your storefront. Selling in person or over chat? You can also create an order manually on their behalf."
        />
      </section>
    );
  }

  // Only the statuses merchants check most often stay as one-click chips:
  // All, Draft (as on Invoices), Paid and Fulfilled. The rest (on hold,
  // awaiting dispatch, lay-buy, refunded, cancelled) live in the "More
  // statuses" select beside the chips, so the chip row doesn't stretch
  // across 9 options.
  const orderChips: FilterChip<OrderTab>[] = [
    { value: "all", label: "All", count: counts.all },
    { value: "draft", label: "Draft", count: counts.draft },
    { value: "paid", label: "Paid", count: counts.paid, showZero: false },
    {
      value: "fulfilled",
      label: "Fulfilled",
      count: counts.fulfilled,
      showZero: false,
    },
  ];

  const MORE_STATUS_OPTIONS: { value: OrderTab; label: string }[] = [
    { value: "on_hold", label: "On hold" },
    { value: "awaiting_dispatch", label: "Awaiting dispatch" },
    { value: "lay_buy", label: "Lay-buy" },
    { value: "refunded", label: "Refunded" },
    { value: "cancelled", label: "Cancelled" },
  ];
  const isMoreStatusTab = MORE_STATUS_OPTIONS.some((o) => o.value === tab);

  const EMPTY_STATE: Record<OrderTab, { title: string; description: string }> =
    {
      draft: {
        title: "No draft orders",
        description:
          "Manually created orders that haven't been submitted yet will appear here.",
      },
      on_hold: {
        title: "No orders on hold",
        description: "Unpaid orders waiting for payment will appear here.",
      },
      paid: {
        title: "No paid orders",
        description: "Orders with confirmed payment will appear here.",
      },
      lay_buy: {
        title: "No lay-buy orders",
        description:
          "Orders being fulfilled before payment is collected will appear here.",
      },
      awaiting_dispatch: {
        title: "No orders awaiting dispatch",
        description: "Orders ready to be shipped will appear here.",
      },
      fulfilled: {
        title: "No fulfilled orders",
        description: "Shipped or delivered orders will appear here.",
      },
      refunded: {
        title: "No refunded orders",
        description: "Refunded orders will appear here.",
      },
      cancelled: {
        title: "No cancelled orders",
        description: "Cancelled orders will appear here.",
      },
      all: {
        title: "No orders yet",
        description:
          "Orders will appear here once customers start placing them.",
      },
    };

  const empty = EMPTY_STATE[tab];

  return (
    <section className="w-full space-y-6">
      <PageHeader
        title="Orders"
        titleAddon={
          <ListLocationFilter
            value={loc.value}
            onChange={changeLocation}
            locations={loc.locations}
          />
        }
      >
        {canCreateManual && (
          <div data-tour="orders-create-manual">
            <CreateManualOrderButton />
          </div>
        )}
      </PageHeader>

      <Tabs value={tab} onValueChange={(v) => setTab(v as OrderTab)}>
        <DataTable
          columns={orderColumns(money)}
          data={rows}
          isLoading={isLoading}
          serverPagination={{
            rowCount: totalCount,
            pagination,
            onPaginationChange: setPagination,
          }}
          onRowClick={(order) => router.push(`/sales/orders/${order.id}`)}
          askAssistant={{
            kind: "orders",
            id: (order) => order.id,
            label: (order) => order.orderNumber,
          }}
          mobileRow={OrdersMobileRow}
          emptyState={{
            title: empty.title,
            description: empty.description,
            action: canCreateManual ? <CreateManualOrderButton /> : undefined,
          }}
          toolbarClassName="@container/toolbar"
          toolbarRight={
            // The two selects beside the chips, as one button where the line
            // has no room for both: a phone, or the assistant open beside it.
            <DropdownMenu modal={false}>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="clean"
                  size="icon"
                  className={cn(
                    "size-9 shrink-0 @min-[58rem]/toolbar:hidden",
                    (isMoreStatusTab || channel !== "all") &&
                      "border-primary text-primary",
                  )}
                  aria-label="Filter by status or channel"
                >
                  <SlidersHorizontal className="size-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-52">
                <DropdownMenuLabel>More statuses</DropdownMenuLabel>
                <DropdownMenuRadioGroup
                  value={tab}
                  onValueChange={(v) => setTab(v as OrderTab)}
                >
                  {MORE_STATUS_OPTIONS.map((opt) => (
                    <DropdownMenuRadioItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </DropdownMenuRadioItem>
                  ))}
                </DropdownMenuRadioGroup>
                <DropdownMenuSeparator />
                <DropdownMenuLabel>Channel</DropdownMenuLabel>
                <DropdownMenuRadioGroup
                  value={channel}
                  onValueChange={setChannel}
                >
                  <DropdownMenuRadioItem value="all">
                    All channels
                  </DropdownMenuRadioItem>
                  {CHANNEL_DISPLAY_OPTIONS.map((opt) => (
                    <DropdownMenuRadioItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </DropdownMenuRadioItem>
                  ))}
                </DropdownMenuRadioGroup>
              </DropdownMenuContent>
            </DropdownMenu>
          }
          serverSearch={{
            value: search,
            onChange: (value) => {
              resetPage();
              setSearch(value);
            },
            placeholder: "Search by order #, id, address...",
          }}
          toolbarLeft={
            <>
              <FilterChips<OrderTab>
                value={tab}
                onChange={setTab}
                chips={orderChips}
                scrollable
              />
              <div
                data-tour="orders-more-statuses"
                className="hidden @min-[58rem]/toolbar:block"
              >
                <Select
                  value={isMoreStatusTab ? tab : ""}
                  onValueChange={(v) => setTab(v as OrderTab)}
                >
                  <SelectTrigger className="w-40">
                    <SelectValue placeholder="More statuses" />
                  </SelectTrigger>
                  <SelectContent>
                    {MORE_STATUS_OPTIONS.map((opt) => (
                      <SelectItem key={opt.value} value={opt.value}>
                        {opt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Select value={channel} onValueChange={setChannel}>
                <SelectTrigger className="hidden w-36 @min-[58rem]/toolbar:flex">
                  <SelectValue placeholder="All channels" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All channels</SelectItem>
                  {CHANNEL_DISPLAY_OPTIONS.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {customerId && (
                <button
                  type="button"
                  onClick={clearCustomer}
                  aria-label="Show every customer's orders"
                  className="flex h-9 shrink-0 items-center gap-1.5 rounded-lg border px-3.5 text-[14px] font-medium whitespace-nowrap hover:bg-muted"
                >
                  {filterCustomer ? customerName(filterCustomer) : "Customer"}
                  <X className="size-3.5 text-muted-foreground" />
                </button>
              )}

              {/* <div className="hidden w-full overflow-x-auto sm:block sm:w-auto">
                <TabsList className="w-max whitespace-nowrap">
                  <TabsTrigger value="draft">
                    <TabLabel label="Draft" count={counts.draft} />
                  </TabsTrigger>
                  <TabsTrigger value="on_hold">
                    <TabLabel label="On hold" count={counts.onHold} />
                  </TabsTrigger>
                  <TabsTrigger value="lay_buy">
                    <TabLabel
                      label="Lay Buy"
                      count={counts.layBuy}
                      showZero={false}
                    />
                  </TabsTrigger>
                  <TabsTrigger value="awaiting_dispatch">
                    <TabLabel
                      label="Awaiting Dispatch"
                      count={counts.awaitingDispatch}
                      showZero={false}
                    />
                  </TabsTrigger>
                  <TabsTrigger value="paid">
                    <TabLabel
                      label="Paid"
                      count={counts.paid}
                      showZero={false}
                    />
                  </TabsTrigger>
                  <TabsTrigger value="fulfilled">
                    <TabLabel
                      label="Fulfilled"
                      count={counts.fulfilled}
                      showZero={false}
                    />
                  </TabsTrigger>
                  <TabsTrigger value="refunded">
                    <TabLabel
                      label="Refunded"
                      count={counts.refunded}
                      showZero={false}
                    />
                  </TabsTrigger>
                  <TabsTrigger value="cancelled">
                    <TabLabel
                      label="Cancelled"
                      count={counts.cancelled}
                      showZero={false}
                    />
                  </TabsTrigger>
                  <TabsTrigger value="all">
                    <TabLabel label="All" count={counts.all} />
                  </TabsTrigger>
                </TabsList>
              </div> */}
            </>
          }
        />

        {isLoading && (
          <div className="mt-3 text-xs text-muted-foreground">Loading…</div>
        )}
      </Tabs>
    </section>
  );
}
