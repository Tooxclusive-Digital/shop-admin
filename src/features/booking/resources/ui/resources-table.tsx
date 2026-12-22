"use client";

import { Store, UserRound } from "lucide-react";
import { useMemo } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";

import Loading from "@/shared/ui/loading";
import { DataTable } from "@/shared/ui/data-table";
import { EmptyState } from "@/shared/ui/empty-state";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { useResources } from "../hooks/use-resources";
import { resourceColumns } from "./resource-columns";
import { ResourceMobileRow } from "./resource-mobile-row";

export function ResourcesTable() {
  const router = useRouter();
  const { data: session, status: authStatus } = useSession();
  const { activeStoreId } = useStoreScope();

  const { resources, isLoading } = useResources(session, activeStoreId);

  const cols = useMemo(() => resourceColumns(), []);

  if (authStatus === "loading" || isLoading) return <Loading />;

  if (!activeStoreId) {
    return (
      <EmptyState
        icon={<Store />}
        title="Select a store"
        description="Choose a store to manage its staff."
      />
    );
  }

  return (
    <section className="space-y-4 mt-10">
      {resources.length === 0 ? (
        <EmptyState
          icon={<UserRound />}
          title="No staff yet"
          description="Add the people who perform your bookable services."
          primaryAction={{
            label: "New staff member",
            onClick: () => router.push("/bookings/services/staff/new"),
          }}
        />
      ) : (
        <DataTable
          columns={cols}
          data={resources}
          mobileRow={ResourceMobileRow}
          onRowClick={(r) => router.push(`/bookings/services/staff/${r.id}`)}
          showSearch={false}
          emptyState={{
            title: "No staff match this filter",
            description: "Try a different search term.",
          }}
        />
      )}
    </section>
  );
}
