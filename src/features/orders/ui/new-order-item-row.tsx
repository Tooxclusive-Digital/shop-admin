"use client";

import { Minus, Plus, Trash2 } from "lucide-react";
import { AppImage } from "@/shared/ui/app-image";
import { Button } from "@/shared/ui/button";
import { useFormatMoney } from "@/shared/utils/format-money";
import { cn } from "@/lib/utils";

/** Compact inline fields, sized like the order page's quantity control
 * (the shared Input is full-width and 40-48px tall). */
const FIELD =
  "rounded-md border border-input bg-background text-[13.5px] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none";

type Props = {
  name: string;
  /** Variant and SKU, under the name. */
  detail?: string | null;
  imageUrl?: string | null;
  isCustom?: boolean;
  quantity: number;
  onQuantityChange: (qty: number) => void;
  /** As typed. */
  price: string;
  onPriceChange: (price: string) => void;
  currency?: string;
  /** e.g. "Only 1 at Lekki showroom". */
  warning?: string | null;
  onRemove: () => void;
};

/**
 * An item on the New order page before it's saved. Laid out like the
 * order page's own rows (OrderItemsCard): image, name, price and total
 * in fixed columns, the quantity under the name. The price is editable
 * here, since nothing is saved yet.
 */
export function NewOrderItemRow({
  name,
  detail,
  imageUrl,
  isCustom = false,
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
    <div className="flex gap-3 px-4 py-4 sm:py-3">
      <div className="size-13 shrink-0 overflow-hidden rounded-md border bg-muted">
        {imageUrl ? (
          <AppImage
            width={52}
            height={52}
            src={imageUrl}
            alt={name}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="h-full w-full" />
        )}
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="grid grid-cols-[minmax(0,1fr)_112px_100px] items-start gap-2">
          <div className="min-w-0">
            <div className="text-[13.5px] font-medium leading-tight capitalize wrap-break-word">
              {name}
              {isCustom && (
                <span className="ml-2 align-middle text-[10px] font-medium text-muted-foreground border rounded px-1 py-0.5 normal-case">
                  Custom
                </span>
              )}
            </div>
            {detail && (
              <div className="mt-0.5 truncate text-xs text-muted-foreground">
                {detail}
              </div>
            )}
          </div>
          <input
            type="number"
            inputMode="decimal"
            min={0}
            step="0.01"
            value={price}
            onChange={(e) => onPriceChange(e.target.value)}
            aria-label={`Price of ${name}`}
            className={cn(FIELD, "h-7 w-full px-2 text-right tabular-nums")}
          />
          <div className="text-right text-[13.5px] font-bold tabular-nums whitespace-nowrap">
            {money(lineTotal, currency)}
          </div>
        </div>

        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="h-6 w-6"
            disabled={quantity <= 1}
            onClick={() => onQuantityChange(quantity - 1)}
            aria-label={`One fewer ${name}`}
          >
            <Minus className="h-3 w-3" />
          </Button>
          <input
            type="number"
            inputMode="numeric"
            min={1}
            value={quantity}
            onChange={(e) => {
              const q = Math.trunc(Number(e.target.value));
              if (q >= 1) onQuantityChange(q);
            }}
            aria-label={`Quantity of ${name}`}
            className={cn(FIELD, "h-6 w-12 px-1 text-center")}
          />
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="h-6 w-6"
            onClick={() => onQuantityChange(quantity + 1)}
            aria-label={`One more ${name}`}
          >
            <Plus className="h-3 w-3" />
          </Button>
          {warning && (
            <span className="ml-2 text-xs text-destructive">{warning}</span>
          )}
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="-my-1 ml-auto h-8 w-8 text-destructive"
            onClick={onRemove}
            aria-label={`Remove ${name}`}
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
