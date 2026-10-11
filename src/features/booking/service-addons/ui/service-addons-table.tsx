"use client";

import { CirclePlus, Store } from "lucide-react";
import { useCallback, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";

import Loading from "@/shared/ui/loading";
import { EmptyState } from "@/shared/ui/empty-state";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { useServiceAddons } from "../hooks/use-service-addons";
import { ServiceAddonsReorderList } from "./service-addons-reorder-list";

export function ServiceAddonsTable({
  onRegisterCreate,
}: {
  /**
   * Hands the create action up to the page header, so the button can sit
   * there for every tab instead of each table floating its own above the
   * list — two buttons doing the same thing, in different places.
   */
  onRegisterCreate?: (fn: () => void) => void;
} = {}) {
  const router = useRouter();
  const { data: session, status: authStatus } = useSession();
  const { activeStoreId } = useStoreScope();

  const { addons, isLoading } = useServiceAddons(session, activeStoreId);

  const openCreate = useCallback(() => {
    router.push("/bookings/services/addons/new");
  }, [router]);

  useEffect(() => {
    onRegisterCreate?.(openCreate);
  }, [onRegisterCreate, openCreate]);

  if (authStatus === "loading" || isLoading) return <Loading />;

  if (!activeStoreId) {
    return (
      <EmptyState
        icon={<Store />}
        title="Select a store"
        description="Choose a store to manage its booking add-ons."
      />
    );
  }

  return (
    <section className="space-y-4">
      {addons.length === 0 ? (
        <EmptyState
          icon={<CirclePlus />}
          title="No add-ons yet"
          description="Optional charges guests can select on any booking, e.g. home service fee, transportation."
          primaryAction={{
            label: "New add-on",
            onClick: openCreate,
          }}
        />
      ) : (
        <div className="space-y-4">
          <ServiceAddonsReorderList
            addons={addons}
            onEdit={(a) => router.push(`/bookings/services/addons/${a.id}`)}
          />
        </div>
      )}
    </section>
  );
}
