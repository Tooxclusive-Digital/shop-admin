"use client";

import { OptionsBuilderCard } from "./options-builder-card";
import { VariantsCard } from "./variants-card";
import { VariantToolbar } from "./variant-toolbar";
import PageHeader from "@/shared/ui/page-header";
import { BackButton } from "@/shared/ui/back-button";
import { usePathname } from "next/navigation";

export function ProductVariants({ productId }: { productId: string }) {
  const pathname = usePathname();

  // This renders in two places: the standalone /variants route (reached
  // from Add Product step 2) and the "Attributes & Variations" tab on
  // the product page. Only the standalone route needs a back link — the
  // tab already sits under the product's own "Back to products".
  const isStandalone = pathname?.endsWith("/variants");

  return (
    <div className="space-y-6">
      {isStandalone && (
        <BackButton href={`/products/${productId}`} label="Back to product" />
      )}

      <PageHeader
        title="Product Variants"
        description="Add options to generate variants, then edit prices and stock straight in the table."
      >
        {/* Product-wide: both act on every variant, so they sit with the
            product's own title. */}
        <VariantToolbar productId={productId} />
      </PageHeader>

      {/* Options above the variants they produce, on one page rather
          than behind tabs. Adding a value regenerates the table below, so
          seeing both at once shows cause and effect — and the table is
          now compact enough that the two fit without scrolling past one
          to reach the other. */}
      <OptionsBuilderCard productId={productId} />

      <VariantsCard productId={productId} />
    </div>
  );
}
