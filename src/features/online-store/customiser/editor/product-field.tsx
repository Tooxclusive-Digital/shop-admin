"use client";

import { X } from "lucide-react";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import {
  ProductPicker,
  ProductThumb,
} from "@/features/marketing/campaigns/email-builder/ui/product-picker";
import { Button } from "@/shared/ui/button";

/**
 * A product as a homepage section saves it. The storefront goes by the
 * slug and shows the product as it is now; the name and photo are only
 * for this editor, so a list of picks can be read without a lookup.
 */
export type SavedProduct = {
  productSlug?: string;
  productName?: string;
  productImage?: string;
};

export const NO_PRODUCT: Required<SavedProduct> = {
  productSlug: "",
  productName: "",
  productImage: "",
};

/** "Linen Shirt" from "linen-shirt", for a pick saved without its name. */
export const productLabel = (p: SavedProduct) =>
  p.productName ||
  (p.productSlug ?? "")
    .replace(/-/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());

/** Choose one product, change it, or take it off. */
export function ProductField({
  label,
  hint,
  value,
  onChange,
  disabled,
}: {
  label: string;
  hint?: string;
  value: SavedProduct;
  onChange: (next: Required<SavedProduct>) => void;
  disabled?: boolean;
}) {
  const { activeStoreId } = useStoreScope();
  const picked = !!value.productSlug;

  return (
    <div className="space-y-1.5">
      <div className="text-xs font-medium">{label}</div>
      <div className="flex items-center gap-2">
        {picked ? (
          <>
            <ProductThumb
              imageUrl={value.productImage}
              name={productLabel(value)}
            />
            <span className="min-w-0 flex-1 truncate text-sm">
              {productLabel(value)}
            </span>
          </>
        ) : null}
        <ProductPicker
          storeId={activeStoreId}
          onPick={(p) =>
            onChange({
              productSlug: p.slug,
              productName: p.name,
              productImage: p.imageUrl ?? "",
            })
          }
        >
          <Button type="button" size="sm" variant="outline" disabled={disabled}>
            {picked ? "Change" : "Choose product"}
          </Button>
        </ProductPicker>
        {picked ? (
          <Button
            type="button"
            size="icon"
            variant="ghost"
            className="size-8 text-muted-foreground hover:text-destructive"
            aria-label={`Remove ${productLabel(value)}`}
            disabled={disabled}
            onClick={() => onChange(NO_PRODUCT)}
          >
            <X className="size-4" />
          </Button>
        ) : null}
      </div>
      {hint ? (
        <div className="text-[12px] text-muted-foreground">{hint}</div>
      ) : null}
    </div>
  );
}
