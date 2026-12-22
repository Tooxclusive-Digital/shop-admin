"use client";

import { ConciergeBell, Store } from "lucide-react";
import { useMemo } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";

import Loading from "@/shared/ui/loading";
import { DataTable } from "@/shared/ui/data-table";
import { EmptyState } from "@/shared/ui/empty-state";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { useServices } from "../hooks/use-services";
import { serviceColumns } from "./service-columns";
import { ServiceMobileRow } from "./service-mobile-row";

export function ServicesTable() {
  const { data: session, status: authStatus } = useSession();
  const { activeStoreId } = useStoreScope();
  const router = useRouter();

  const { services, isLoading } = useServices(session, activeStoreId);

  const cols = useMemo(() => serviceColumns(), []);

  if (authStatus === "loading" || isLoading) return <Loading />;

  if (!activeStoreId) {
    return (
      <EmptyState
        icon={<Store />}
        title="Select a store"
        description="Choose a store to manage its services."
      />
    );
  }

  return (
    <section className="space-y-4">
      {services.length === 0 ? (
        <EmptyState
          icon={<ConciergeBell />}
          title="No services yet"
          description="Add a service so customers can view pricing and book appointments from your storefront."
          primaryAction={{
            label: "New service",
            href: "/bookings/services/new",
          }}
        />
      ) : (
        <DataTable
          columns={cols}
          data={services}
          mobileRow={ServiceMobileRow}
          showSearch={false}
          onRowClick={(s) => router.push(`/bookings/services/${s.id}`)}
          emptyState={{
            title: "No services match this filter",
            description: "Try a different search term.",
          }}
        />
      )}
    </section>
  );
}
