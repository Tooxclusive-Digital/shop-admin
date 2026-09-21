"use client";

import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetFooter,
} from "@/shared/ui/sheet";
import { ScrollArea } from "@/shared/ui/scroll-area";
import { useFormatMoney } from "@/shared/utils/format-money";
import { posVariantTitle, posVariantSubtitle } from "../utils/pos-variant-label";
import type { POSCartLine, POSCustomItem, POSDiscount } from "../types/pos.type";

type Props = {
  open: boolean;
  onClose: () => void;
  currency?: string;
  cart: POSCartLine[];
  customItems: POSCustomItem[];
  discounts: POSDiscount[];
  shippingFee: number;
  applyVat: boolean;
  /** e.g. "VAT (7.50%)" — the real tax's name/rate, not a hardcoded
   * guess (see usePOSTax). */
  taxLabel: string;
  subtotal: number;
  tax: number;
  total: number;
  customerLabel: string | null;
  paymentMethodLabel: string;
};

function lineTotal(line: POSCartLine): number {
  return (
    (line.unitPriceOverride ?? line.variant.suggestedUnitPrice ?? 0) *
    line.quantity
  );
}

/**
 * A last-look read-only summary before checkout — separate from
 * CompleteOrderModal, which is the actual payment step. This one is
 * purely for sanity-checking what's in the cart (items, totals,
 * customer, payment method already picked) with nothing here writable;
 * every field is changed from where it already lives (cart line,
 * Discount/Shipping buttons, the header's payment method picker).
 *
 * A sheet, not a dialog: the item list has no real upper bound (a busy
 * counter sale can run to dozens of lines), and a fixed-height dialog
 * with an inner scroll cap fights that instead of just using the full
 * viewport height the way a sheet does. Same
 * SheetHeader/ScrollArea-flex-1/SheetFooter shape this codebase already
 * uses for other scrollable-content sheets (see
 * confirm-dispatch-sheet.tsx).
 */
export function ReviewOrderSheet({
  open,
  onClose,
  currency,
  cart,
  customItems,
  discounts,
  shippingFee,
  applyVat,
  taxLabel,
  subtotal,
  tax,
  total,
  customerLabel,
  paymentMethodLabel,
}: Props) {
  const { money } = useFormatMoney();

  return (
    <Sheet open={open} onOpenChange={(v) => !v && onClose()}>
      <SheetContent className="flex h-full w-full flex-col gap-0 bg-white p-0 sm:max-w-[480px]">
        <SheetHeader className="shrink-0 border-b px-4 pt-6 pb-4">
          <SheetTitle>Review Order</SheetTitle>
        </SheetHeader>

        <div className="shrink-0 grid grid-cols-2 gap-3 border-b px-4 py-3 text-xs">
          <div>
            <p className="text-xs text-muted-foreground">Customer</p>
            <p className="font-medium">
              {customerLabel ?? "Walk-in customer"}
            </p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Payment method</p>
            <p className="font-medium">{paymentMethodLabel}</p>
          </div>
        </div>

        <ScrollArea className="min-h-0 flex-1 px-4 py-3">
          <p className="mb-2 text-xs font-semibold">
            Items ({cart.length + customItems.length})
          </p>
          <div className="divide-y">
            {cart.length === 0 && customItems.length === 0 ? (
              <p className="py-8 text-center text-xs text-muted-foreground">
                No items in this order.
              </p>
            ) : (
              <>
                {cart.map((line) => (
                  <div
                    key={line.variantId}
                    className="flex items-center justify-between gap-3 py-2 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium">
                        {posVariantTitle(line.variant)}
                      </p>
                      {posVariantSubtitle(line.variant) && (
                        <p className="truncate text-xs text-muted-foreground">
                          {posVariantSubtitle(line.variant)}
                        </p>
                      )}
                      <p className="text-xs text-muted-foreground">
                        {line.quantity} ×{" "}
                        {money(
                          line.unitPriceOverride ??
                            line.variant.suggestedUnitPrice ??
                            0,
                          currency,
                        )}
                      </p>
                    </div>
                    <span className="shrink-0 font-medium">
                      {money(lineTotal(line), currency)}
                    </span>
                  </div>
                ))}
                {customItems.map((item, index) => (
                  <div
                    key={`custom-${index}`}
                    className="flex items-center justify-between gap-3 py-2 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium">{item.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {item.quantity} × {money(item.unitPrice, currency)}
                      </p>
                    </div>
                    <span className="shrink-0 font-medium">
                      {money(item.unitPrice * item.quantity, currency)}
                    </span>
                  </div>
                ))}
              </>
            )}
          </div>
        </ScrollArea>

        <SheetFooter className="shrink-0 gap-2 border-t px-4 py-4">
          <div className="space-y-1.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Subtotal</span>
              <span className="font-medium">{money(subtotal, currency)}</span>
            </div>
            {applyVat && (
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">{taxLabel}</span>
                <span className="font-medium">{money(tax, currency)}</span>
              </div>
            )}
            {discounts.map((d, index) => (
              <div key={index} className="flex items-center justify-between">
                <span className="text-muted-foreground">{d.label}</span>
                <span className="font-medium text-destructive">
                  -{money(d.amount, currency)}
                </span>
              </div>
            ))}
            {shippingFee > 0 && (
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Shipping</span>
                <span className="font-medium">
                  {money(shippingFee, currency)}
                </span>
              </div>
            )}
            <div className="flex items-center justify-between border-t pt-1.5 text-sm font-bold">
              <span>Total</span>
              <span>{money(total, currency)}</span>
            </div>
          </div>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
