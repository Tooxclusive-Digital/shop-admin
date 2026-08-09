/* eslint-disable @typescript-eslint/no-explicit-any */
// features/customers/components/admin-customers-client.tsx
"use client";

import { useMemo, useState } from "react";
import type { PaginationState } from "@tanstack/react-table";
import { useSession } from "next-auth/react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import Loading from "@/shared/ui/loading";
import PageHeader from "@/shared/ui/page-header";
import { DataTable } from "@/shared/ui/data-table";
import { EmptyState } from "@/shared/ui/empty-state";
import { useRouter } from "next/navigation";
import {
  useAdminCustomers,
  useAdminCustomerCounts,
} from "../hooks/use-admin-customers";
import { useDebounceValue } from "@/shared/hooks/use-debounce";
import { adminCustomersColumns } from "./admin-customers-columns";
import { useFormatMoney } from "@/shared/utils/format-money";
import { CreateCustomerSheet } from "./create-customer-modal";
import { FaPlus } from "react-icons/fa6";
import { Button } from "@/shared/ui/button";
import { LuImport } from "react-icons/lu";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import type { AdminCustomerRow } from "../types/admin-customer.type";
import { CustomerBulkUploadModal } from "./customer-bulk-upload-modal";
import { FilterChip, FilterChips } from "@/shared/ui/filter-chips";

type CustomerTab = "all" | "subscribed" | "inactive";

export default function AdminCustomersClient() {
  const axios = useAxiosAuth();
  const { activeStoreId } = useStoreScope();
  const { data: session, status: authStatus } = useSession();
  const router = useRouter();
  const { money } = useFormatMoney();

  const [tab, setTab] = useState<CustomerTab>("all");
  const [isBulkOpen, setIsBulkOpen] = useState(false);
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 100,
  });

  const debouncedSearch = useDebounceValue(search, 400);

  // Reset to page 1 whenever the result set changes shape.
  const resetPage = () =>
    setPagination((p) => (p.pageIndex === 0 ? p : { ...p, pageIndex: 0 }));
  const handleTabChange = (next: CustomerTab) => {
    resetPage();
    setTab(next);
  };
  const handleSearchChange = (next: string) => {
    resetPage();
    setSearch(next);
  };

  // Server-driven: one page at a time, tab filters and search applied by
  // the backend — a store with 6000 customers pages through all of them
  // instead of silently capping at 500.
  const query = useMemo(
    () => ({
      limit: pagination.pageSize,
      offset: pagination.pageIndex * pagination.pageSize,
      search: debouncedSearch.trim() || undefined,
      includeInactive: true,
      includeSubscribers: tab !== "inactive",
      marketingStatus: tab === "subscribed" ? ("subscribed" as const) : undefined,
      onlyInactive: tab === "inactive" || undefined,
      storeId: activeStoreId,
    }),
    [activeStoreId, tab, debouncedSearch, pagination],
  );

  const { data, isLoading, refetch } = useAdminCustomers(query, session, axios);

  const counts = useAdminCustomerCounts(
    {
      storeId: activeStoreId,
      search: debouncedSearch.trim() || undefined,
      includeInactive: true,
    },
    session,
    axios,
  );

  const rows: AdminCustomerRow[] = useMemo(() => {
    const raw = data?.rows ?? [];
    return raw.map((r: any) => ({
      ...r,
      email: r.email ?? r.billingEmail ?? "",
      lastLogin: r.lastLogin ?? r.lastLoginAt ?? null,
      entityType: r.entityType ?? "customer",
      marketingStatus: r.marketingStatus ?? r.status ?? null,
    }));
  }, [data]);
  const totalCount = data?.count ?? 0;

  const chips: FilterChip<CustomerTab>[] = [
    { value: "all", label: "All", count: counts.all },
    {
      value: "subscribed",
      label: "Subscribed",
      count: counts.subscribed,
      showZero: false,
    },
    {
      value: "inactive",
      label: "Inactive",
      count: counts.inactive,
      showZero: false,
    },
  ];

  if (authStatus === "loading" || isLoading) return <Loading />;

  if (counts.all === 0 && !debouncedSearch.trim()) {
    return (
      <section className="space-y-4">
        <PageHeader
          title="Customers"
          description="Manage customers for your company."
          tooltip="Search customers by name, email, phone. View details and manage status."
        />
        <EmptyState
          illustration={{ src: "/illustrations/loving.svg", alt: "" }}
          title="No customers yet"
          description="Customers will appear here once they sign up or place an order."
          primaryAction={{
            label: "Add customer",
            onClick: () => setOpen(true),
          }}
          secondaryAction={{
            label: "Import customers",
            onClick: () => setIsBulkOpen(true),
          }}
        />
        <CustomerBulkUploadModal
          isOpen={isBulkOpen}
          onClose={() => setIsBulkOpen(false)}
          endpoint={`/api/admin/customers/bulk/${activeStoreId ?? "null"}`}
          onSuccess={() => refetch()}
        />
        <CreateCustomerSheet open={open} onClose={() => setOpen(false)} />
      </section>
    );
  }

  return (
    <section className="space-y-4">
      <PageHeader
        title="Customers"
        description="Manage customers for your company."
        tooltip="Search customers by name, email, phone. View details and manage status."
      >
        <Button onClick={() => setIsBulkOpen(true)}>
          <LuImport size={16} /> Import
        </Button>
        <Button onClick={() => setOpen(true)}>
          <FaPlus /> Add Customer
        </Button>
      </PageHeader>

      <section className="mt-10">
        <DataTable
          columns={adminCustomersColumns(money)}
          data={rows}
          onRowClick={(customer) => {
            if (customer.entityType === "subscriber") return;
            router.push(`/customers/${customer.id}`);
          }}
          serverPagination={{
            rowCount: totalCount,
            pagination,
            onPaginationChange: setPagination,
          }}
          serverSearch={{
            value: search,
            onChange: handleSearchChange,
            placeholder: "Search by name, email, phone, status…",
          }}
          toolbarLeft={
            <FilterChips<CustomerTab>
              value={tab}
              onChange={handleTabChange}
              chips={chips}
              wrap
            />
          }
        />
      </section>

      <CustomerBulkUploadModal
        isOpen={isBulkOpen}
        onClose={() => setIsBulkOpen(false)}
        endpoint={`/api/admin/customers/bulk/${activeStoreId ?? "null"}`}
        onSuccess={() => refetch()}
      />
      <CreateCustomerSheet open={open} onClose={() => setOpen(false)} />
    </section>
  );
}
