"use client";

import { useMemo, useState } from "react";
import { DataTable } from "@/shared/ui/data-table";
import Loading from "@/shared/ui/loading";
import { productColumns } from "./product-columns";
import type { ProductListRow } from "../types/product.type";
import { useGetProducts } from "../hooks/use-product";
import { Tabs } from "@/shared/ui/tabs";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useProductCountsForTabs } from "../hooks/use-product-counts";
import { useRouter } from "next/navigation";
import { FilterChips, type FilterChip } from "@/shared/ui/filter-chips";
import { ProductsMobileRow } from "./products-mobile-row";
import { useProductPermissions } from "../hooks/use-product-permissions";
import { useAuthPermissions } from "@/lib/auth/use-permissions";
import { EmptyState } from "@/shared/ui/empty-state";

type StatusTab = "active" | "draft" | "archived";

export function ProductTable({ data = [] }: { data?: ProductListRow[] }) {
  const axios = useAxiosAuth();
  const { activeStoreId } = useStoreScope();
  const router = useRouter();

  const { permissions, session, status: authStatus } = useAuthPermissions();
  const { canDelete, canUpdate } = useProductPermissions(permissions);

  // Memoize so columns don't recreate on every render
  const columns = useMemo(
    () => productColumns({ canDelete, canUpdate }),
    [canDelete, canUpdate],
  );

  // Local state for which status tab is active
  const [statusTab, setStatusTab] = useState<StatusTab>("active");

  const query = useMemo(
    () => ({
      storeId: activeStoreId || undefined,
      limit: 500,
      offset: 0,
      status: statusTab === "active" ? undefined : statusTab,
    }),
    [statusTab, activeStoreId],
  );

  const { data: list, isLoading: isListLoading } = useGetProducts(
    query,
    session,
  );

  const { counts, isLoading: isCountsLoading } = useProductCountsForTabs(
    session,
    axios,
    {
      storeId: activeStoreId || undefined,
      statuses: [
        { key: "active", status: "active" },
        { key: "draft", status: "draft" },
        { key: "archived", status: "archived" },
      ],
    },
  );

  if (authStatus === "loading" || isListLoading || isCountsLoading) {
    return <Loading />;
  }

  const rows = data.length ? data : (list?.rows ?? []);

  const totalProducts =
    (counts.active ?? 0) + (counts.draft ?? 0) + (counts.archived ?? 0);

  // No products at all yet — replace the table with guidance instead of an empty grid.
  if (totalProducts === 0) {
    return (
      <EmptyState
        illustration={{ src: "/illustrations/unboxing.svg", alt: "" }}
        title="No products yet"
        description="This is where your catalogue will live. Add a product with pricing, images, and inventory, and it'll show up here — ready to publish to your storefront."
        primaryAction={{ label: "Add product", href: "/products/new" }}
      />
    );
  }

  const chips: FilterChip<StatusTab>[] = [
    { value: "active", label: "Published", count: counts.active ?? 0 },
    { value: "draft", label: "Draft", count: counts.draft ?? 0 },
    { value: "archived", label: "Archived", count: counts.archived ?? 0 },
  ];

  return (
    <Tabs value={statusTab} onValueChange={(v) => setStatusTab(v as StatusTab)}>
      <DataTable
        columns={columns}
        data={rows}
        filterKey="name"
        filterPlaceholder="Search by product name..."
        mobileRow={ProductsMobileRow}
        onRowClick={
          canUpdate
            ? (product) =>
                router.push(
                  product.productType === "bundle"
                    ? `/products/bundles/${product.id}`
                    : `/products/${product.id}`,
                )
            : undefined
        }
        emptyState={{
          title: "No products in this view",
          description: "Try a different status tab or search term.",
        }}
        toolbarLeft={
          !data.length ? (
            <>
              {/* ✅ Mobile chips */}
              <FilterChips<StatusTab>
                value={statusTab}
                onChange={setStatusTab}
                chips={chips}
                wrap
              />
            </>
          ) : null
        }
      />
    </Tabs>
  );
}
