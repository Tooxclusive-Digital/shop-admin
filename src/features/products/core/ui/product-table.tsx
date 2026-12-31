"use client";

import { Package } from "lucide-react";
import { useMemo, useState } from "react";
import type { PaginationState } from "@tanstack/react-table";
import { useDebounceValue } from "@/shared/hooks/use-debounce";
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
import { useQueryClient } from "@tanstack/react-query";
import { ProductImportModal } from "./product-import-modal";
import {
  ALL_CATEGORIES,
  ProductCategoryFilter,
} from "./product-category-filter";

type StatusTab = "active" | "draft" | "archived";

export function ProductTable({ data = [] }: { data?: ProductListRow[] }) {
  const axios = useAxiosAuth();
  const { activeStoreId, activeStoreCurrency } = useStoreScope();
  const router = useRouter();

  const { permissions, session, status: authStatus } = useAuthPermissions();
  const { canDelete, canUpdate, canCreate } =
    useProductPermissions(permissions);

  const queryClient = useQueryClient();
  const [importOpen, setImportOpen] = useState(false);

  // Products land straight in the list, so the cached page would otherwise
  // still show the pre-import catalogue.
  const handleImported = () => {
    queryClient.invalidateQueries({ queryKey: ["products"] });
  };

  const importModal = activeStoreId ? (
    <ProductImportModal
      isOpen={importOpen}
      onClose={() => setImportOpen(false)}
      storeId={activeStoreId}
      onSuccess={handleImported}
    />
  ) : null;

  // Memoize so columns don't recreate on every render
  const columns = useMemo(
    () =>
      productColumns({
        canDelete,
        canUpdate,
        currency: activeStoreCurrency ?? "USD",
      }),
    [canDelete, canUpdate, activeStoreCurrency],
  );

  // Local state for which status tab is active
  const [statusTab, setStatusTab] = useState<StatusTab>("active");
  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState(ALL_CATEGORIES);
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 100,
  });
  const debouncedSearch = useDebounceValue(search, 400);

  const resetPage = () =>
    setPagination((p) => (p.pageIndex === 0 ? p : { ...p, pageIndex: 0 }));
  const handleTabChange = (next: StatusTab) => {
    resetPage();
    setStatusTab(next);
  };
  const handleCategoryChange = (next: string) => {
    resetPage();
    setCategoryId(next);
  };

  // Server-driven: one page at a time, search + status + category on the
  // backend.
  const query = useMemo(
    () => ({
      storeId: activeStoreId || undefined,
      limit: pagination.pageSize,
      offset: pagination.pageIndex * pagination.pageSize,
      search: debouncedSearch.trim() || undefined,
      status: statusTab === "active" ? undefined : statusTab,
      categoryId: categoryId === ALL_CATEGORIES ? undefined : categoryId,
    }),
    [statusTab, activeStoreId, pagination, debouncedSearch, categoryId],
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
    },
  );

  if (authStatus === "loading" || isListLoading || isCountsLoading) {
    return <Loading />;
  }

  const rows = data.length ? data : (list?.rows ?? []);
  const totalCount = list?.total ?? 0;

  const totalProducts =
    (counts.active ?? 0) + (counts.draft ?? 0) + (counts.archived ?? 0);

  // No products at all yet — replace the table with guidance instead of an empty grid.
  if (totalProducts === 0) {
    return (
      <>
        <EmptyState
          icon={<Package />}
          title="No products yet"
          description="This is where your catalogue will live. Add a product with pricing, images, and inventory, and it'll show up here — ready to publish to your storefront."
          primaryAction={{ label: "Add product", href: "/products/new" }}
          secondaryAction={
            canCreate && activeStoreId
              ? {
                  label: "Import from CSV",
                  onClick: () => setImportOpen(true),
                }
              : undefined
          }
        />
        {importModal}
      </>
    );
  }

  const chips: FilterChip<StatusTab>[] = [
    { value: "active", label: "Published", count: counts.active ?? 0 },
    { value: "draft", label: "Draft", count: counts.draft ?? 0 },
    { value: "archived", label: "Archived", count: counts.archived ?? 0 },
  ];

  return (
    <Tabs
      value={statusTab}
      onValueChange={(v) => handleTabChange(v as StatusTab)}
    >
      <DataTable
        columns={columns}
        data={rows}
        filterKey="name"
        filterPlaceholder="Search by name, SKU or barcode..."
        askAssistant={{
          kind: "products",
          id: (product) => product.id,
          label: (product) => product.name,
        }}
        serverPagination={
          data.length
            ? undefined
            : {
                rowCount: totalCount,
                pagination,
                onPaginationChange: setPagination,
              }
        }
        serverSearch={
          data.length
            ? undefined
            : {
                value: search,
                onChange: (value) => {
                  resetPage();
                  setSearch(value);
                },
                placeholder: "Search by name, SKU or barcode...",
              }
        }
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
          description: "Try a different status tab, category or search term.",
        }}
        toolbarLeft={
          !data.length ? (
            <div className="flex flex-wrap items-center gap-2">
              <div data-tour="products-status-tabs">
                {/* ✅ Mobile chips */}
                <FilterChips<StatusTab>
                  value={statusTab}
                  onChange={handleTabChange}
                  chips={chips}
                  wrap
                />
              </div>
              <ProductCategoryFilter
                session={session}
                value={categoryId}
                onChange={handleCategoryChange}
              />
            </div>
          ) : null
        }
      />
    </Tabs>
  );
}
