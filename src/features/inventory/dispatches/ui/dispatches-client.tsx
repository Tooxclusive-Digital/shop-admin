"use client";

import { Truck } from "lucide-react";
import { useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import {
  useListDispatches,
  type DispatchStatus,
} from "../hooks/use-dispatches";
import { DataTable } from "@/shared/ui/data-table";
import { dispatchesColumns } from "./dispatches-columns";
import { DispatchMobileRow } from "./dispatch-mobile-row";
import { FilterChips, type FilterChip } from "@/shared/ui/filter-chips";
import Loading from "@/shared/ui/loading";
import { EmptyState } from "@/shared/ui/empty-state";
import { FaStore } from "react-icons/fa";
import { useFormatMoney } from "@/shared/utils/format-money";

type StatusFilter = DispatchStatus | "all";

const chips: FilterChip<StatusFilter>[] = [
  { value: "all", label: "All" },
  { value: "pending", label: "Pending" },
  { value: "dispatched", label: "Dispatched" },
  { value: "cancelled", label: "Cancelled" },
];

export function DispatchesClient() {
  const axios = useAxiosAuth();
  const { data: session, status: authStatus } = useSession();
  const { activeStoreId } = useStoreScope();
  const { money } = useFormatMoney();
  const columns = useMemo(() => dispatchesColumns(money), [money]);
  // Overview's Dispatch requests row opens straight on the pending ones.
  const searchParams = useSearchParams();
  const router = useRouter();
  const [statusFilter, setStatusFilter] = useState<StatusFilter>(
    searchParams.get("status") === "pending" ? "pending" : "all",
  );

  const { data: dispatches = [], isLoading } = useListDispatches(
    activeStoreId,
    statusFilter === "all" ? undefined : statusFilter,
    session,
    axios,
  );

  if (authStatus === "loading" || isLoading) return <Loading />;

  if (!activeStoreId) {
    return (
      <EmptyState
        icon={<FaStore />}
        title="No store selected"
        description="Select a store to view dispatches."
        secondaryAction={{ label: "Manage stores", href: "/settings/stores" }}
      />
    );
  }

  if (statusFilter === "all" && dispatches.length === 0) {
    return (
      <section className="mt-10 space-y-4">
        <EmptyState
          icon={<Truck />}
          title="No dispatches yet"
          description="When an order is ready to ship, it'll land here for you to pack and dispatch."
        />
      </section>
    );
  }

  return (
    <section className="mt-10 space-y-4">
      <DataTable
        columns={columns}
        data={dispatches}
        filterKey="search"
        filterPlaceholder="Search by order number, customer..."
        mobileRow={DispatchMobileRow}
        onRowClick={(d) => router.push(`/inventory/dispatches/${d.orderId}`)}
        toolbarClassName="pb-8"
        emptyState={{
          title:
            statusFilter === "pending"
              ? "No pending dispatches"
              : "No dispatches found",
          description:
            statusFilter === "pending"
              ? "When orders are ready to ship, they will appear here."
              : "No dispatches match the selected filter.",
        }}
        toolbarLeft={
          <FilterChips<StatusFilter>
            value={statusFilter}
            onChange={setStatusFilter}
            chips={chips}
            wrap={false}
            scrollable
          />
        }
      />
    </section>
  );
}
