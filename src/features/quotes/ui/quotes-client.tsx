// features/quotes/components/quotes-client.tsx
"use client";

import { useMemo, useState } from "react";
import type { PaginationState } from "@tanstack/react-table";
import { useDebounceValue } from "@/shared/hooks/use-debounce";
import { useSession } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import {
  ListLocationFilter,
  useListLocation,
} from "@/features/location-access/list-location-filter";
import PageHeader from "@/shared/ui/page-header";
import Loading from "@/shared/ui/loading";
import { Tabs } from "@/shared/ui/tabs";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import type { ListQuotesParams, Quote } from "../types/quote.type";
import { useGetQuotes } from "../hooks/use-quotes";
import { useQuoteCountsForTabs } from "../hooks/use-quotes-count";
import { DataTable } from "@/shared/ui/data-table";
import { quoteColumns } from "./quote-columns";
import { FilterChips } from "@/shared/ui/filter-chips";
import { QuotesMobileRow } from "./quotes-mobile-row";
import { Button } from "@/shared/ui/button";
import { Plus, MessageSquareQuote } from "lucide-react";
import { EmptyState } from "@/shared/ui/empty-state";
import { useFormatMoney } from "@/shared/utils/format-money";

const NEW_QUOTE_HREF = "/sales/rfqs/new";

type QuoteTab = "all" | "new" | "in_progress" | "converted" | "archived";

const VALID_TABS: QuoteTab[] = [
  "all",
  "new",
  "in_progress",
  "converted",
  "archived",
];

function isValidTab(value: string | null): value is QuoteTab {
  return VALID_TABS.includes(value as QuoteTab);
}

const TAB_TO_STATUS: Record<QuoteTab, ListQuotesParams["status"]> = {
  all: undefined,
  new: "new",
  in_progress: "in_progress",
  converted: "converted",
  archived: "archived",
};

const EMPTY_STATE: Record<QuoteTab, { title: string; description: string }> = {
  new: {
    title: "No new quote requests",
    description: "New quote requests submitted by customers will appear here.",
  },
  in_progress: {
    title: "Nothing in progress",
    description: "Quotes you're actively working on will appear here.",
  },
  converted: {
    title: "No converted quotes yet",
    description: "Quotes turned into orders or invoices will appear here.",
  },
  archived: {
    title: "No archived quotes",
    description: "Quotes you've archived will appear here.",
  },
  all: {
    title: "No quote requests yet",
    description: "Quote requests submitted by customers will appear here.",
  },
};

export default function QuotesClient() {
  const { data: session, status: authStatus } = useSession();
  const axios = useAxiosAuth();
  const { activeStoreId } = useStoreScope();
  const { money } = useFormatMoney();
  const router = useRouter();
  const searchParams = useSearchParams();

  // Read tab from URL, fall back to "new"
  const statusParam = searchParams.get("status");
  const tab: QuoteTab = isValidTab(statusParam) ? statusParam : "new";

  const [search, setSearch] = useState("");
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 100,
  });
  const debouncedSearch = useDebounceValue(search, 400);
  const resetPage = () =>
    setPagination((p) => (p.pageIndex === 0 ? p : { ...p, pageIndex: 0 }));

  // Write tab back to URL
  const setTab = (value: QuoteTab) => {
    resetPage();
    const params = new URLSearchParams(searchParams.toString());
    params.set("status", value);
    router.replace(`/sales/rfqs?${params.toString()}`);
  };

  const loc = useListLocation();
  const changeLocation = (v: string) => {
    loc.setValue(v);
    resetPage();
  };

  const counts = useQuoteCountsForTabs(
    session,
    axios,
    activeStoreId,
    loc.locationId,
  );

  // Server-driven: one page at a time; search runs on the backend.
  const params = useMemo<ListQuotesParams>(
    () => ({
      limit: pagination.pageSize,
      offset: pagination.pageIndex * pagination.pageSize,
      search: debouncedSearch.trim() || undefined,
      status: TAB_TO_STATUS[tab],
      storeId: activeStoreId || "",
      includeArchived: true,
      locationId: loc.locationId,
    }),
    [tab, activeStoreId, loc.locationId, pagination, debouncedSearch],
  );

  const { data, isLoading } = useGetQuotes(session, axios, params);

  if (authStatus === "loading" || counts.isLoading) return <Loading />;

  const rows: Quote[] = data?.rows ?? [];
  const totalCount = data?.count ?? 0;
  const empty = EMPTY_STATE[tab];

  if (counts.all === 0) {
    return (
      <section className="space-y-6">
        <PageHeader
          title="Quote Requests"
          titleAddon={
            <ListLocationFilter
              value={loc.value}
              onChange={changeLocation}
              locations={loc.locations}
            />
          }
        >
          <Button onClick={() => router.push(NEW_QUOTE_HREF)}>
            <Plus className="mr-2 h-4 w-4" />
            New Quote
          </Button>
        </PageHeader>

        <EmptyState
          icon={<MessageSquareQuote />}
          title="No quote requests yet"
          description="When a customer asks for custom pricing, or you start one on their behalf, it'll show up here for you to review, price, and turn into an order or invoice."
          primaryAction={{
            label: "New Quote",
            onClick: () => router.push(NEW_QUOTE_HREF),
          }}
        />
      </section>
    );
  }

  return (
    <section className="space-y-6">
      <PageHeader
        title="Quote Requests"
        titleAddon={
          <ListLocationFilter
            value={loc.value}
            onChange={changeLocation}
            locations={loc.locations}
          />
        }
      >
        <Button onClick={() => router.push(NEW_QUOTE_HREF)}>
          <Plus className="mr-2 h-4 w-4" />
          New Quote
        </Button>
      </PageHeader>

      <Tabs value={tab} onValueChange={(v) => setTab(v as QuoteTab)}>
        <DataTable
          columns={quoteColumns(money)}
          data={isLoading ? [] : rows}
          serverPagination={{
            rowCount: totalCount,
            pagination,
            onPaginationChange: setPagination,
          }}
          serverSearch={{
            value: search,
            onChange: (value) => {
              resetPage();
              setSearch(value);
            },
            placeholder: "Search by quote #, name or email…",
          }}
          mobileRow={QuotesMobileRow}
          onRowClick={(quote) => router.push(`/sales/rfqs/${quote.id}`)}
          emptyState={{
            title: empty.title,
            description: empty.description,
            action: (
              <Button onClick={() => router.push(NEW_QUOTE_HREF)}>
                <Plus className="mr-2 h-4 w-4" />
                New Quote
              </Button>
            ),
          }}
          toolbarLeft={
            <>
              <FilterChips<QuoteTab>
                value={tab}
                onChange={setTab}
                chips={[
                  { value: "new", label: "New", count: counts.new },
                  {
                    value: "in_progress",
                    label: "In progress",
                    count: counts.inProgress,
                  },
                  {
                    value: "converted",
                    label: "Converted",
                    count: counts.converted,
                    showZero: false,
                  },
                  {
                    value: "archived",
                    label: "Archived",
                    count: counts.archived,
                    showZero: false,
                  },
                  { value: "all", label: "All", count: counts.all },
                ]}
                wrap
              />
            </>
          }
        />
      </Tabs>
    </section>
  );
}
