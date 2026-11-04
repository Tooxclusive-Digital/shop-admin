"use client";

import { Trash2 } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";

export type TransferLine = {
  productVariantId: string;
  quantity: string;
  productName?: string | null;
  variantTitle?: string | null;
  sku?: string | null;
  isNew?: boolean;
};

type Props = {
  line: TransferLine;
  /** What the origin can spare, when the backend refused this line. */
  stockError?: { available: number; shortage: number };
  onQuantityChange: (quantity: string) => void;
  /** Leave out to hide the remove button (a transfer keeps one line). */
  onRemove?: () => void;
};

/**
 * One item on a transfer form: the variant, a quantity stepper and a
 * remove button. Shared by the new transfer and edit items pages.
 */
export function TransferLineRow({
  line,
  stockError,
  onQuantityChange,
  onRemove,
}: Props) {
  const hasError = !!stockError;

  return (
    <div className="space-y-1">
      <div className="grid grid-cols-12 gap-2 items-center">
        {/* Variant cell */}
        <div className="md:col-span-9 col-span-7">
          <div
            className={[
              "flex flex-col justify-center min-h-9 px-3 py-1.5 border rounded-md",
              hasError ? "border-red-400 bg-red-50" : "bg-muted/40",
            ].join(" ")}
          >
            <span className="text-xs font-medium truncate">
              {line.productName ?? "Unknown product"}
              {line.variantTitle ? (
                <span
                  className={
                    hasError
                      ? "text-red-400 font-normal"
                      : "text-muted-foreground font-normal"
                  }
                >
                  {" "}
                  — {line.variantTitle}
                </span>
              ) : null}
            </span>
            {line.sku ? (
              <span
                className={[
                  "text-[10px] truncate",
                  hasError ? "text-red-400" : "text-muted-foreground",
                ].join(" ")}
              >
                SKU: {line.sku}
              </span>
            ) : null}
          </div>
        </div>

        {/* Qty cell */}
        <div className="md:col-span-3 col-span-4">
          <div className="flex items-center gap-1">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-9 w-9 p-0 shrink-0"
              onClick={() => {
                const current = Number(line.quantity);
                if (current > 1) onQuantityChange(String(current - 1));
              }}
            >
              −
            </Button>
            <Input
              type="number"
              min={1}
              value={line.quantity}
              onChange={(e) => onQuantityChange(e.target.value)}
              className={[
                "text-center px-1",
                hasError ? "border-red-400 text-red-600" : "",
              ].join(" ")}
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-9 w-9 p-0 shrink-0"
              onClick={() =>
                onQuantityChange(String(Number(line.quantity) + 1))
              }
            >
              +
            </Button>
            {onRemove && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={onRemove}
                className="p-1 text-muted-foreground hover:text-red-500"
              >
                <Trash2 className="w-4 h-4" />
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Inline stock error per line */}
      {stockError && (
        <p className="text-xs text-red-600 pl-1">
          Only {stockError.available} available — short by {stockError.shortage}
        </p>
      )}
    </div>
  );
}
