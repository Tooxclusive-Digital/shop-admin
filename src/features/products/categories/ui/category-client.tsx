// features/products/categories/components/categories-client.tsx
"use client";

import { FolderOpen } from "lucide-react";
import { useMemo } from "react";
import { useRouter } from "next/navigation";
import { DataTable } from "@/shared/ui/data-table";
import Loading from "@/shared/ui/loading";
import { categoryColumns } from "./category-columns";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { useCategories } from "../hooks/use-categories";
import { CategoriesMobileRow } from "./categories-mobile-row";
import { useCategoryPermissions } from "../hooks/use-category-permissions";
import { useAuthPermissions } from "@/lib/auth/use-permissions";
import { EmptyState } from "@/shared/ui/empty-state";

export function CategoriesClient() {
  const router = useRouter();
  const axios = useAxiosAuth();
  const { activeStoreId } = useStoreScope();

  const { permissions, session } = useAuthPermissions();
  const { canDelete, canUpdate } =
    useCategoryPermissions(permissions);

  const { categories, isLoading } = useCategories(
    session,
    axios,
    activeStoreId,
  );

  const parentName = useMemo(() => {
    const map = new Map((categories ?? []).map((c) => [c.id, c.name] as const));
    return (parentId: string | null) =>
      parentId ? (map.get(parentId) ?? "—") : "—";
  }, [categories]);

  // add parentName for mobile row (so it doesn't need to know getParentName)
  const rows = useMemo(() => {
    return (categories ?? []).map((c) => ({
      ...c,
      parentName: c.parentId ? parentName(c.parentId) : null,
    }));
  }, [categories, parentName]);

  const cols = useMemo(
    () =>
      categoryColumns({
        onEdit: (row) => router.push(`/products/categories/${row.id}`),
        getParentName: parentName,
        canDelete,
      }),
    [parentName, router, canDelete],
  );

  if (isLoading) return <Loading />;

  if (rows.length === 0) {
    return (
      <EmptyState
        icon={<FolderOpen />}
        title="No collections yet"
        description="Collections group related products together — like 'Summer Sale' or 'Best Sellers' — so shoppers can browse by theme instead of scrolling your entire catalogue. Create one and start adding products to it."
        primaryAction={{
          label: "New collection",
          href: "/products/categories/new?tab=collections",
        }}
      />
    );
  }

  return (
    <section className="space-y-4">
      <div className="mt-10">
        <DataTable
          columns={cols}
          data={rows}
          filterKey="name"
          filterPlaceholder="Search collections..."
          onRowClick={
            canUpdate
              ? (row) => router.push(`/products/categories/${row.id}`)
              : undefined
          }
          mobileRow={CategoriesMobileRow}
          emptyState={{
            title: "No collections match your search",
          }}
        />
      </div>
    </section>
  );
}
