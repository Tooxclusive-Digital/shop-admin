"use client";

import { useState, useCallback, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";

import Loading from "@/shared/ui/loading";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/shared/ui/alert-dialog";
import { EmptyState } from "@/shared/ui/empty-state";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import {
  useServiceCategories,
  useDeleteServiceCategory,
} from "../hooks/use-service-categories";
import type { ServiceCategory } from "../types/service-category.type";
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

  const [deleting, setDeleting] = useState<ServiceCategory | null>(null);
  const openCreate = useCallback(() => {
    router.push("/bookings/services/categories/new");
  }, [router]);

  useEffect(() => {
    onRegisterCreate?.(openCreate);
  }, [onRegisterCreate, openCreate]);

  const deleteCategory = useDeleteServiceCategory(deleting?.id ?? "");

  if (authStatus === "loading" || isLoading) return <Loading />;

  if (!activeStoreId) {
    return (
      <EmptyState
        illustration={{ src: "/illustrations/chilling.svg", alt: "" }}
        title="Select a store"
        description="Choose a store to manage its service categories."
      />
    );
  }

  return (
    <section className="space-y-4">
      {categories.length === 0 ? (
        <EmptyState
          illustration={{ src: "/illustrations/plant.svg", alt: "" }}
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
            onDelete={(c) => setDeleting(c)}
          />
        </div>
      )}

      <AlertDialog
        open={!!deleting}
        onOpenChange={(open) => {
          if (!open) setDeleting(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this category?</AlertDialogTitle>
            <AlertDialogDescription>
              {deleting?.name} will be removed. This can only be done once no
              services are assigned to it.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={async () => {
                await deleteCategory();
                setDeleting(null);
              }}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Yes, delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
