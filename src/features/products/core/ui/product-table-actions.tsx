"use client";

import { useState } from "react";
import { Button } from "@/shared/ui/button";
import { FaPlus } from "react-icons/fa6";
import { Upload } from "lucide-react";
import Link from "next/link";
import { useQueryClient } from "@tanstack/react-query";
import { useAuthPermissions } from "@/lib/auth/use-permissions";
import { useProductPermissions } from "../hooks/use-product-permissions";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { ProductImportModal } from "./product-import-modal";

export function ProductTableActions() {
  const { permissions } = useAuthPermissions();
  const { canCreate } = useProductPermissions(permissions);
  const { activeStoreId } = useStoreScope();
  const queryClient = useQueryClient();

  const [importOpen, setImportOpen] = useState(false);

  // Imported products land straight in the list behind this header, so the
  // cached page would otherwise still show the pre-import catalogue.
  const handleImported = () => {
    queryClient.invalidateQueries({ queryKey: ["products"] });
  };

  if (!canCreate) return null;

  return (
    <>
      {/* Import is the secondary path — a merchant does this once, on
          migration, then never again — so it stays outline next to the
          filled Add Product. */}
      {activeStoreId && (
        <Button variant="outline" onClick={() => setImportOpen(true)}>
          <Upload className="size-4" />
          Import
        </Button>
      )}

      <Link href="/products/new?tab=products" data-tour="products-add">
        <Button>
          <FaPlus /> Add Product
        </Button>
      </Link>

      {activeStoreId && (
        <ProductImportModal
          isOpen={importOpen}
          onClose={() => setImportOpen(false)}
          storeId={activeStoreId}
          onSuccess={handleImported}
        />
      )}
    </>
  );
}
