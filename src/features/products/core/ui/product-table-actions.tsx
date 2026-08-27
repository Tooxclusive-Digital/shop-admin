"use client";

import { Button } from "@/shared/ui/button";
import { FaPlus } from "react-icons/fa6";
import Link from "next/link";
import { useAuthPermissions } from "@/lib/auth/use-permissions";
import { useProductPermissions } from "../hooks/use-product-permissions";

export function ProductTableActions() {
  const { permissions } = useAuthPermissions();
  const { canCreate } = useProductPermissions(permissions);

  return (
    <>
      {canCreate && (
        <Link href="/products/new?tab=products" data-tour="products-add">
          <Button>
            <FaPlus /> Add Product
          </Button>
        </Link>
      )}
    </>
  );
}
