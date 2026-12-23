"use client";

import { motion } from "framer-motion";
import { ChevronDown, ChevronUp, Plus, X } from "lucide-react";
import {
  ProductPicker,
  ProductThumb,
} from "@/features/marketing/campaigns/email-builder/ui/product-picker";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { Button } from "@/shared/ui/button";
import { productLabel, type SavedProduct } from "./product-field";

const MAX_PRODUCTS = 8;

/** The products in Balogun's opening band, in the order they stand. */
export function BandProducts({
  products,
  onChange,
  disabled,
}: {
  products: SavedProduct[];
  onChange: (next: SavedProduct[]) => void;
  disabled?: boolean;
}) {
  const { activeStoreId } = useStoreScope();

  const move = (k: number, dir: -1 | 1) => {
    const next = [...products];
    [next[k], next[k + dir]] = [next[k + dir], next[k]];
    onChange(next);
  };

  return (
    <div className="space-y-2">
      {products.map((p, k) => (
        <motion.div
          key={p.productSlug}
          layout
          transition={{ type: "spring", stiffness: 500, damping: 38 }}
          className="flex items-center gap-2 rounded-md border bg-card p-2"
        >
          <ProductThumb imageUrl={p.productImage} name={productLabel(p)} />
          <span className="min-w-0 flex-1 truncate text-sm">
            {productLabel(p)}
          </span>
          <Button
            type="button"
            size="icon"
            variant="ghost"
            className="size-7"
            aria-label={`Move ${productLabel(p)} up`}
            disabled={disabled || k === 0}
            onClick={() => move(k, -1)}
          >
            <ChevronUp className="size-4" />
          </Button>
          <Button
            type="button"
            size="icon"
            variant="ghost"
            className="size-7"
            aria-label={`Move ${productLabel(p)} down`}
            disabled={disabled || k === products.length - 1}
            onClick={() => move(k, 1)}
          >
            <ChevronDown className="size-4" />
          </Button>
          <Button
            type="button"
            size="icon"
            variant="ghost"
            className="size-7 text-muted-foreground hover:text-destructive"
            aria-label={`Remove ${productLabel(p)}`}
            disabled={disabled}
            onClick={() => onChange(products.filter((_, i) => i !== k))}
          >
            <X className="size-4" />
          </Button>
        </motion.div>
      ))}
      {products.length < MAX_PRODUCTS ? (
        <ProductPicker
          storeId={activeStoreId}
          onPick={(p) => {
            if (products.some((x) => x.productSlug === p.slug)) return;
            onChange([
              ...products,
              {
                productSlug: p.slug,
                productName: p.name,
                productImage: p.imageUrl ?? "",
              },
            ]);
          }}
        >
          <Button
            type="button"
            size="sm"
            variant="secondary"
            disabled={disabled}
          >
            <Plus className="size-4" />
            Add product
          </Button>
        </ProductPicker>
      ) : null}
      <div className="text-[12px] text-muted-foreground">
        {products.length
          ? "Prices and stock are always the ones on the product. More than four slide in."
          : "None picked, so your four newest products show."}
      </div>
    </div>
  );
}
