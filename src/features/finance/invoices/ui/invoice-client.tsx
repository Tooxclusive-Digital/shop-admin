// features/invoices/components/invoice-client.tsx
"use client";

import { FileText } from "lucide-react";
import { useMemo, useState } from "react";
import type { PaginationState } from "@tanstack/react-table";
import { useSession } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useDebounceValue } from "@/shared/hooks/use-debounce";
import { DataTable } from "@/shared/ui/data-table";
import { Tabs } from "@/shared/ui/tabs";
import Loading from "@/shared/ui/loading";
import {
  ListLocationFilter,
  useListLocation,
} from "@/features/location-access/list-location-filter";
import PageHeader from "@/shared/ui/page-header";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { invoiceColumns } from "./invoice-columns";
import { useFormatMoney } from "@/shared/utils/format-money";
import { useGetInvoices } from "../hooks/use-invoices";
import { useInvoiceCountsForTabs } from "../hooks/use-invoice-counts";
import { FilterChips, type FilterChip } from "@/shared/ui/filter-chips";
import { InvoicesMobileRow } from "./invoices-mobile-row";
import { EmptyState } from "@/shared/ui/empty-state";

type Tab = "draft" | "issued" | "partially_paid" | "paid" | "all";

const VALID_TABS: Tab[] = ["draft", "issued", "partially_paid", "paid", "all"];

function isValidTab(value: string | null): value is Tab {
  return VALID_TABS.includes(value as Tab);
}

export function InvoiceClient() {
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const { activeStoreId } = useStoreScope();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { money } = useFormatMoney();

  const statusParam = searchParams.get("status");
  const tab: Tab = isValidTab(statusParam) ? statusParam : "all";

  const [search, setSearch] = useState("");
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 100,
  });
  const debouncedSearch = useDebounceValue(search, 400);
  const resetPage = () =>
    setPagination((p) => (p.pageIndex === 0 ? p : { ...p, pageIndex: 0 }));

  const setTab = (value: Tab) => {
    resetPage();
    const params = new URLSearchParams(searchParams.toString());
    params.set("status", value);
    router.replace(`/sales/invoices?${params.toString()}`);
  };

  const loc = useListLocation();
  const changeLocation = (v: string) => {
    loc.setValue(v);
    resetPage();
  };

  const counts = useInvoiceCountsForTabs(
    session,
    axios,
    activeStoreId,
    loc.locationId,
  );

  // Server-driven: one page at a time.
  const { data = [], isLoading } = useGetInvoices(
    {
      storeId: activeStoreId,
      locationId: loc.locationId,
      status: tab === "all" ? undefined : tab,
      q: debouncedSearch.trim() || undefined,
      limit: pagination.pageSize,
      offset: pagination.pageIndex * pagination.pageSize,
    },
    session,
    axios,
  );

  const invoices = Array.isArray(data) ? [] : (data?.rows ?? []);
  const totalCount = Array.isArray(data) ? 0 : (data?.count ?? 0);
  const cols = useMemo(() => invoiceColumns(money), [money]);

  const chips: FilterChip<Tab>[] = [
    { value: "all", label: "All", count: counts.all },
    { value: "draft", label: "Draft", count: counts.draft },
    { value: "issued", label: "Issued", count: counts.issued },
    {
      value: "partially_paid",
      label: "Partial",
      count: counts.partiallyPaid,
      showZero: false,
    },
    { value: "paid", label: "Paid", count: counts.paid, showZero: false },
  ];

  const EMPTY_STATE: Record<Tab, { title: string; description: string }> = {
    all: {
      title: "No invoices yet",
      description: "Invoices will appear here once they are created.",
    },
    draft: {
      title: "No draft invoices",
      description: "Invoices that haven't been issued yet will appear here.",
    },
    issued: {
      title: "No issued invoices",
      description: "Invoices sent to customers will appear here.",
    },
    partially_paid: {
      title: "No partially paid invoices",
      description:
        "Invoices with some but not all of the balance paid will appear here.",
    },
    paid: {
      title: "No paid invoices",
      description: "Invoices with full payment received will appear here.",
    },
  };

  // then in DataTable
  const empty = EMPTY_STATE[tab];

  if (isLoading || counts.isLoading) return <Loading />;

  if (counts.all === 0) {
    return (
      <div className="space-y-4">
        <PageHeader
          title="Invoices"
          titleAddon={
            <ListLocationFilter
              value={loc.value}
              onChange={changeLocation}
              locations={loc.locations}
            />
          }
        />

        <EmptyState
          icon={<FileText />}
          title="No invoices yet"
          description="Invoices are generated from quotes and orders, not created from scratch here. Once you convert a quote or confirm an order that needs billing, its invoice will show up in this list."
          secondaryAction={{ label: "Go to Orders", href: "/sales/orders" }}
        />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title="Invoices"
        titleAddon={
          <ListLocationFilter
            value={loc.value}
            onChange={changeLocation}
            locations={loc.locations}
          />
        }
      />

      <Tabs value={tab} onValueChange={(v) => setTab(v as Tab)}>
        <div className="mt-4">
          <DataTable
            columns={cols}
            data={invoices}
            serverPagination={{
              rowCount: totalCount,
              pagination,
              onPaginationChange: setPagination,
            }}
            mobileRow={InvoicesMobileRow}
            onRowClick={(inv) => router.push(`/sales/invoices/${inv.id}`)}
            emptyState={{
              title: empty.title,
              description: empty.description,
            }}
            serverSearch={{
              value: search,
              onChange: (value) => {
                resetPage();
                setSearch(value);
              },
              placeholder: "Search by customer, order #, invoice #...",
            }}
            toolbarLeft={
              <>
                <FilterChips<Tab>
                  value={tab}
                  onChange={setTab}
                  chips={chips}
                  wrap
                />
              </>
            }
          />
        </div>
      </Tabs>
    </div>
  );
}
