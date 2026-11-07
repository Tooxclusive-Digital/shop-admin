"use client";

import { useMemo } from "react";
import { useRouter } from "next/navigation";
import { DataTable } from "@/shared/ui/data-table";
import Loading from "@/shared/ui/loading";
import PageHeader from "@/shared/ui/page-header";
import { EmptyState } from "@/shared/ui/empty-state";
import { Button } from "@/shared/ui/button";
import { Plus, Layers } from "lucide-react";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { useGetProducts } from "@/features/products/core/hooks/use-product";
import { productColumns } from "@/features/products/core/ui/product-columns";
import { ProductsMobileRow } from "@/features/products/core/ui/products-mobile-row";
import { useAuthPermissions } from "@/lib/auth/use-permissions";
import { useProductPermissions } from "@/features/products/core/hooks/use-product-permissions";

export function BundlesClient() {
  const router = useRouter();
  const { activeStoreId, activeStoreCurrency } = useStoreScope();
  const { permissions, session, status: authStatus } = useAuthPermissions();
  const { canCreate, canDelete, canUpdate } =
    useProductPermissions(permissions);

  const columns = useMemo(
    () =>
      productColumns({
        canDelete,
        canUpdate,
        currency: activeStoreCurrency ?? "USD",
      }),
    [canDelete, canUpdate, activeStoreCurrency],
  );

  const { data: list, isLoading } = useGetProducts(
    { storeId: activeStoreId, productType: "bundle" },
    session,
  );

  const rows = list?.rows ?? [];

  if (authStatus === "loading" || isLoading) return <Loading />;

  return (
    <section className="space-y-4">
      <PageHeader
        title="Bundles"
        description="Sell a curated set of products together — customers pick their own variant for each item."
        tooltip="Bundles are built from your existing products. Stock is drawn from each component's real inventory — you never manage bundle stock separately."
      >
        {canCreate && (
          <Button onClick={() => router.push("/products/bundles/new")}>
            <Plus className="w-4 h-4 mr-2" />
            New bundle
          </Button>
        )}
      </PageHeader>

      {rows.length === 0 ? (
        <EmptyState
          icon={<Layers />}
          title="No bundles yet"
          description="Group a few of your products into a bundle — like 'Starter Kit' or 'Gift Set' — with a discount off the combined price."
          primaryAction={
            canCreate
              ? { label: "New bundle", href: "/products/bundles/new" }
              : undefined
          }
        />
      ) : (
        <div className="mt-6">
          <DataTable
            columns={columns}
            data={rows}
            filterKey="name"
            filterPlaceholder="Search bundles..."
            mobileRow={ProductsMobileRow}
            onRowClick={
              canUpdate
                ? (row) => router.push(`/products/bundles/${row.id}`)
                : undefined
            }
          />
        </div>
      )}
    </section>
  );
}
