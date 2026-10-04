"use client";

import { useState } from "react";
import { Button } from "@/shared/ui/button";
import { FaPlus } from "react-icons/fa6";
import { Barcode, MoreHorizontal, Upload } from "lucide-react";
import Link from "next/link";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import { useQueryClient } from "@tanstack/react-query";
import { useAuthPermissions } from "@/lib/auth/use-permissions";
import { useProductPermissions } from "../hooks/use-product-permissions";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { ProductImportModal } from "./product-import-modal";
import { BarcodesModal } from "@/features/products/barcodes/ui/barcodes-modal";
import { usePlanFeature } from "@/features/subscription/hooks/use-plan-feature";
import { useSession } from "next-auth/react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { usePlugin } from "@/features/settings/plugins/hooks/use-plugins";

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

  // Two different questions, and both have to be yes: the plan says
  // whether barcodes are available to buy into, the plugin says whether
  // this merchant actually uses them. Barcodes is the one plugin with no
  // sidebar entry to hide — this button is its only door, so the check
  // belongs here.
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const { enabled: barcodesPluginOn } = usePlugin("barcodes", session, axios);

  // Imported products land straight in the list behind this header, so the
  // cached page would otherwise still show the pre-import catalogue.
  const handleImported = () => {
    queryClient.invalidateQueries({ queryKey: ["products"] });
  };

  if (!canCreate) return null;

  const showBarcodes = !!activeStoreId && canUseBarcodes && barcodesPluginOn;

  return (
    <>
      <Link href="/products/new?tab=products" data-tour="products-add">
        <Button>
          <FaPlus /> Add Product
        </Button>
      </Link>

      {/* Import (once, on migration) and Barcodes (a catch-up after an
          import or after turning the plugin on) are both occasional, so
          they share one menu after Add Product rather than each holding a
          button on a page visited every day. */}
      {activeStoreId && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="outline"
              // The default size, squared: it takes Add Product's height,
              // whatever that resolves to, instead of a fixed icon size.
              className="aspect-square px-0"
              aria-label="More product actions"
            >
              <MoreHorizontal className="size-5" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-52">
            <DropdownMenuItem onSelect={() => setImportOpen(true)}>
              <Upload className="size-4" />
              Import products
            </DropdownMenuItem>
            {showBarcodes && (
              <DropdownMenuItem onSelect={() => setBarcodesOpen(true)}>
                <Barcode className="size-4" />
                Barcodes and labels
              </DropdownMenuItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      )}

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
