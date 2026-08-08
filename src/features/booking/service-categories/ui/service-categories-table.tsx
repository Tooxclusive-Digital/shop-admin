"use client";

import { useMemo, useState } from "react";
import { useSession } from "next-auth/react";

import Loading from "@/shared/ui/loading";
import { DataTable } from "@/shared/ui/data-table";
import { Button } from "@/shared/ui/button";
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
import { serviceCategoryColumns } from "./service-category-columns";
import { ServiceCategoryFormSheet } from "./service-category-form-sheet";

export function ServiceCategoriesTable() {
  const { data: session, status: authStatus } = useSession();
  const { activeStoreId } = useStoreScope();

  const { categories, isLoading } = useServiceCategories(session, activeStoreId);

  const [editing, setEditing] = useState<ServiceCategory | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [deleting, setDeleting] = useState<ServiceCategory | null>(null);

  const deleteCategory = useDeleteServiceCategory(deleting?.id ?? "");

  const cols = useMemo(
    () =>
      serviceCategoryColumns({
        onEdit: (c) => {
          setEditing(c);
          setFormOpen(true);
        },
        onDelete: (c) => setDeleting(c),
      }),
    [],
  );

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
    <section className="space-y-4 mt-10">
      {categories.length === 0 ? (
        <EmptyState
          illustration={{ src: "/illustrations/chilling.svg", alt: "" }}
          title="No categories yet"
          description="Group related services together, e.g. Bridal, Editorial."
          primaryAction={{
            label: "New category",
            onClick: () => {
              setEditing(null);
              setFormOpen(true);
            },
          }}
        />
      ) : (
        <DataTable
          columns={cols}
          data={categories}
          showSearch={false}
          toolbarRight={
            <Button
              onClick={() => {
                setEditing(null);
                setFormOpen(true);
              }}
            >
              New category
            </Button>
          }
          emptyState={{
            title: "No categories match this filter",
            description: "Try a different search term.",
          }}
        />
      )}

      <ServiceCategoryFormSheet
        open={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditing(null);
        }}
        category={editing}
        storeId={activeStoreId}
      />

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
              {deleting?.name} will be removed. Services in this category won&apos;t
              be deleted — they&apos;ll just become uncategorized.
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
