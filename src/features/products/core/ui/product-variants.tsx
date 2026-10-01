"use client";

import { useSession } from "next-auth/react";

import { OptionsBuilderCard } from "./options-builder-card";
import { VariantsCard } from "./variants-card";
import { VariantToolbar } from "./variant-toolbar";
import PageHeader from "@/shared/ui/page-header";
import { BackButton } from "@/shared/ui/back-button";
import { usePathname } from "next/navigation";
import { useGetProduct } from "../hooks/use-product";

export function ProductVariants({ productId }: { productId: string }) {
  const pathname = usePathname();
  const { data: session } = useSession();
  const { data: product } = useGetProduct(productId, session);

  // This renders in two places: the standalone /variants route (reached
  // from Add Product step 2) and the "Attributes & Variations" tab on
  // the product page. Only the standalone route needs a back link — the
  // tab already sits under the product's own "Back to products".
  const isStandalone = pathname?.endsWith("/variants");

  // A simple product is one thing with one price, carried by a single
  // default variant. Adding an option would split it into several, which
  // contradicts the type chosen on the Edit Product tab — so the builder
  // is not offered here. Changing the product to variable brings it back.
  //
  // Defaults to variable while the product loads, matching the edit form:
  // hiding the builder first and revealing it a moment later reads as a
  // glitch, where the reverse is just the page finishing.
  const isSimple =
    ((product as { productType?: string } | undefined)?.productType ??
      "variable") === "simple";

  return (
    <div className="space-y-6">
      {isStandalone && (
        <BackButton href={`/products/${productId}`} label="Back to product" />
      )}

      <PageHeader
        title={isSimple ? "Product Details" : "Product Variants"}
        description={
          isSimple
            ? "This is a simple product, so it has one price and one stock count. Switch it to a variable product on the Edit Product tab to add options like size or colour."
            : "Add options to generate variants, then edit prices and stock straight in the table."
        }
        tooltip={
          isSimple
            ? "Its price and stock are edited here like a single variant. You can still generate and print a barcode for it."
            : "Each combination of options becomes a variant with its own price, stock and SKU. Three colours and two sizes make six."
        }
      >
        {/* Product-wide: both act on every variant, so they sit with the
            product's own title. Kept for simple products — a single
            variant still has a barcode worth generating and printing. */}
        <VariantToolbar productId={productId} />
      </PageHeader>

      {/* Options above the variants they produce, on one page rather
          than behind tabs. Adding a value regenerates the table below, so
          seeing both at once shows cause and effect — and the table is
          now compact enough that the two fit without scrolling past one
          to reach the other. */}
      {!isSimple && <OptionsBuilderCard productId={productId} />}

      <VariantsCard productId={productId} isSimple={isSimple} />
    </div>
  );
}
