"use client";

import { Package, Trash2 } from "lucide-react";
import { AppImage } from "@/shared/ui/app-image";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { QuantityStepper } from "@/shared/ui/quantity-stepper";
import { useFormatMoney } from "@/shared/utils/format-money";

type Props = {
  name: string;
  /** The variant, left out for a product's only variant. */
  variantTitle?: string | null;
  sku?: string | null;
  imageUrl?: string | null;
  quantity: number;
  onQuantityChange: (qty: number) => void;
  /** Editable price as typed; leave onPriceChange out to show it read-only. */
  price: string;
  onPriceChange?: (price: string) => void;
  currency?: string;
  /** e.g. "Only 2 at Lekki showroom". */
  warning?: string | null;
  onRemove: () => void;
};

/**
 * One line on a create page (new order, new quote) before it's saved:
 * the item, its quantity and price, and remove. Saved lines live on the
 * order and quote pages, which keep their own rows.
 */
export function DraftLineRow({
  name,
  variantTitle,
  sku,
  imageUrl,
  quantity,
  onQuantityChange,
  price,
  onPriceChange,
  currency,
  warning,
  onRemove,
}: Props) {
  const { money } = useFormatMoney();
  const lineTotal = (Number(price) || 0) * quantity;

  return (
    <div className="flex flex-wrap items-center gap-3 px-4 py-3">
      <div className="flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-md bg-muted">
        {imageUrl ? (
          <AppImage
            src={imageUrl}
            alt={name}
            width={44}
            height={44}
            className="size-full object-cover"
          />
        ) : (
          <Package className="size-4 text-muted-foreground" />
        )}
      </div>

      <div className="min-w-0 flex-1 basis-40">
        <p className="truncate text-sm font-medium">{name}</p>
        {(variantTitle || sku) && (
          <p className="truncate text-xs text-muted-foreground">
            {[variantTitle, sku ? `SKU ${sku}` : null]
              .filter(Boolean)
              .join(" · ")}
          </p>
        )}
        {warning && <p className="text-xs text-destructive">{warning}</p>}
      </div>

      <QuantityStepper
        value={quantity}
        onChange={(q) => onQuantityChange(Math.max(q, 1))}
        itemName={name}
      />

      <div className="w-32">
        {onPriceChange ? (
          <Input
            type="number"
            inputMode="decimal"
            min={0}
            step="0.01"
            value={price}
            onChange={(e) => onPriceChange(e.target.value)}
            aria-label={`Price of ${name}`}
            className="text-right"
          />
        ) : (
          <p className="text-right text-sm text-muted-foreground">
            {price === "" ? "—" : money(Number(price), currency)}
          </p>
        )}
      </div>

      <p className="w-32 text-right text-sm font-medium">
        {money(lineTotal, currency)}
      </p>

      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="size-8 text-muted-foreground hover:text-destructive"
        onClick={onRemove}
        aria-label={`Remove ${name}`}
      >
        <Trash2 className="size-4" />
      </Button>
    </div>
  );
}
