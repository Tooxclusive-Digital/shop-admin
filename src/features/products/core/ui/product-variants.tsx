"use client";

import { OptionsBuilderCard } from "./options-builder-card";
import { VariantsCard } from "./variants-card";
import PageHeader from "@/shared/ui/page-header";

export function ProductVariants({ productId }: { productId: string }) {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Product Variants"
        description="Add options, generate variants, then edit pricing, SKU and details."
      />

      <section className="space-y-3">
        <div>
          <h2 className="font-medium">Attributes</h2>
          <p className="text-sm text-muted-foreground">
            Define the options (Size, Colour, etc.) this product varies by.
          </p>
        </div>
        <OptionsBuilderCard productId={productId} />
      </section>

      <section className="space-y-3">
        <VariantsCard productId={productId} />
      </section>
    </div>
  );
}
