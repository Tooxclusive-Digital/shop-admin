"use client";

import { Button } from "@/shared/ui/button";
import { FaPlus } from "react-icons/fa6";
import Link from "next/link";
import { ExportMenu } from "@/shared/ui/export-menu";
import { useAuthPermissions } from "@/lib/auth/use-permissions";
import { useProductPermissions } from "../hooks/use-product-permissions";
import { useStoreScope } from "@/lib/providers/store-scope-provider";

export function ProductTableActions() {
  const { activeStoreId } = useStoreScope();
  const { permissions } = useAuthPermissions();
  const { canCreate } = useProductPermissions(permissions);

  return (
    <>
      {canCreate && (
        <Link href="/products/new?tab=products">
          <Button>
            <FaPlus /> Add Product
          </Button>
        </Link>
      )}
      <ExportMenu
        exportPath="/api/catalog/products/export-products"
        query={{ storeId: activeStoreId || undefined, status: "active" }}
      />
    </>
  );
}
