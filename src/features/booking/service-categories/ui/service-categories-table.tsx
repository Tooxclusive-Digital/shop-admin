"use client";

import { FolderOpen, Store } from "lucide-react";
import { useCallback, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";

import Loading from "@/shared/ui/loading";
import { EmptyState } from "@/shared/ui/empty-state";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { useServiceCategories } from "../hooks/use-service-categories";
import { ServiceCategoriesReorderList } from "./service-categories-reorder-list";

export function ServiceCategoriesTable({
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

  const { categories, isLoading } = useServiceCategories(
    session,
    activeStoreId,
  );

  const openCreate = useCallback(() => {
    router.push("/bookings/services/categories/new");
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
        description="Choose a store to manage its service categories."
      />
    );
  }

  return (
    <section className="space-y-4">
      {categories.length === 0 ? (
        <EmptyState
          icon={<FolderOpen />}
          title="No categories yet"
          description="Group related services together, e.g. Bridal, Editorial."
          primaryAction={{
            label: "New category",
            onClick: openCreate,
          }}
        />
      ) : (
        <div className="space-y-4">
          <ServiceCategoriesReorderList
            categories={categories}
            onEdit={(c) => router.push(`/bookings/services/categories/${c.id}`)}
          />
        </div>
      )}
    </section>
  );
}
