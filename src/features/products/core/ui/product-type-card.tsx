"use client";

import { useFormContext, useWatch } from "react-hook-form";
import { EDGE } from "@/shared/config/section-edges";
import { Layers, Package } from "lucide-react";
import { SectionHeading } from "@/shared/ui/section-heading";
import { ProductChoiceTile } from "./product-choice-tile";

/**
 * Simple or variable as two described choices side by side, instead of a
 * dropdown of "Simple" and "Variable" that asked a merchant to know the
 * terms. The choice decides whether the product has one price and stock
 * or a set of variants.
 */
export function ProductTypeCard() {
  const form = useFormContext();
  const type = useWatch({ control: form.control, name: "productType" });
  const isSimple = type === "simple";
  const choose = (value: "simple" | "variable") =>
    form.setValue("productType", value, { shouldDirty: true });

  return (
    <div className={`rounded-lg border p-4 space-y-4 ${EDGE.organise}`}>
      <SectionHeading>Product type</SectionHeading>
      <div
        role="radiogroup"
        aria-label="Product type"
        className="grid grid-cols-2 gap-3"
      >
        <ProductChoiceTile
          selected={isSimple}
          onSelect={() => choose("simple")}
          icon={<Package />}
          title="One price and stock"
          body="A single item, like a candle or a book."
        />
        <ProductChoiceTile
          selected={!isSimple}
          onSelect={() => choose("variable")}
          icon={<Layers />}
          title="Has options"
          body="Sizes, colours or other choices, each with its own price and stock."
        />
      </div>
    </div>
  );
}
