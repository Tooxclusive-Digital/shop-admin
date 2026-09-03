"use client";

import { useState } from "react";
import { Button } from "@/shared/ui/button";
import { FaPlus } from "react-icons/fa6";
import { Barcode, Upload } from "lucide-react";
import Link from "next/link";
import { useQueryClient } from "@tanstack/react-query";
import { useAuthPermissions } from "@/lib/auth/use-permissions";
import { useProductPermissions } from "../hooks/use-product-permissions";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { ProductImportModal } from "./product-import-modal";
import { BarcodesModal } from "@/features/products/barcodes/ui/barcodes-modal";
import { usePlanFeature } from "@/features/subscription/hooks/use-plan-feature";

export function ProductTableActions() {
  const { permissions } = useAuthPermissions();
  const { canCreate } = useProductPermissions(permissions);
  const { activeStoreId } = useStoreScope();
  const queryClient = useQueryClient();

  const [importOpen, setImportOpen] = useState(false);
  const [barcodesOpen, setBarcodesOpen] = useState(false);

  // The barcodes nav entry carried planFeature: "barcodes" (Starter and
  // up). Moving it into this button has to carry the gate with it,
  // otherwise removing the page would hand the feature to everyone.
  const { hasAccess: canUseBarcodes } = usePlanFeature("barcodes");

  // Imported products land straight in the list behind this header, so the
  // cached page would otherwise still show the pre-import catalogue.
  const handleImported = () => {
    queryClient.invalidateQueries({ queryKey: ["products"] });
  };

  if (!canCreate) return null;

  return (
    <>
      {/* Order matters: Import and Add Product are the pair a merchant
          reaches for, and they stay side by side. Barcodes — an
          occasional housekeeping run — sits to their left rather than
          wedged between them. */}
      {activeStoreId && canUseBarcodes && (
        <Button variant="outline" onClick={() => setBarcodesOpen(true)}>
          <Barcode className="size-4" />
          Barcodes
        </Button>
      )}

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
        <BarcodesModal
          isOpen={barcodesOpen}
          onClose={() => setBarcodesOpen(false)}
          storeId={activeStoreId}
        />
      )}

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
