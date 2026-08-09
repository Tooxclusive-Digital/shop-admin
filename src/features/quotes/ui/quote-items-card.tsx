/* eslint-disable @next/next/no-img-element */
"use client";

import * as React from "react";
import { Trash2, Minus, Plus, Loader2 } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { useFormatMoney } from "@/shared/utils/format-money";

type Item = {
  id: string;
  nameSnapshot: string;
  variantSnapshot?: string | null;
  quantity: number;
  unitPriceMinor?: string | number | null;
  imageUrl?: string | null;
  attributes?: Record<string, unknown> | null;
};

type Props = {
  currency?: string;
  items: Item[];
  isUpdating?: boolean;
  onChangeQuantity?: (itemId: string, quantity: number) => void;
  onRemoveItem?: (itemId: string) => void;
  onEditPrice?: (item: {
    itemId: string;
    itemName: string;
    /** Naira. null when the item has not been priced yet. */
    unitPrice: number | null;
  }) => void;
  canEdit?: boolean;
};

export function QuoteItemsCard({
  currency,
  items,
  isUpdating,
  onChangeQuantity,
  onRemoveItem,
  onEditPrice,
  canEdit = true,
}: Props) {
  const [editingItemId, setEditingItemId] = React.useState<string | null>(null);
  const [draftQty, setDraftQty] = React.useState<string>("");
  const { money } = useFormatMoney();

  const count = items?.length ?? 0;

  const getLineTotal = (it: Item) => {
    const price = Number(it.unitPriceMinor ?? 0);
    return price * Number(it.quantity ?? 0);
  };

  const commitQty = (itemId: string, fallbackQty: number) => {
    const parsed = Number(draftQty);

    if (!parsed || parsed <= 0) {
      setEditingItemId(null);
      return;
    }

    if (parsed !== fallbackQty) {
      onChangeQuantity?.(itemId, parsed);
    }

    setEditingItemId(null);
  };

  return (
    <section className="rounded-lg border bg-white">
      <div className="flex items-center justify-between border-b px-4 py-3">
        <h3 className="text-sm sm:text-base font-semibold">
          Items <span className="text-muted-foreground">({count})</span>
        </h3>
      </div>

      <div className="divide-y">
        {count === 0 ? (
          <div className="p-4 text-sm text-muted-foreground">
            No items found for this quote.
          </div>
        ) : (
          items.map((it) => {
            const lineTotal = getLineTotal(it);
            const qty = Number(it.quantity ?? 0);
            const isEditing = editingItemId === it.id;
            // NOTE: despite the name, unit_price_minor stores MAJOR units
            // (not minor/cents) — verified against production data. So
            // format with money(), not fromMinor().
            //
            // null until the item has been quoted, which is distinct from a
            // genuine zero price.
            const hasPrice =
              it.unitPriceMinor !== null && it.unitPriceMinor !== undefined;
            const unitPrice = Number(it.unitPriceMinor ?? 0);

            return (
              <div key={it.id} className="flex gap-3 px-4 py-4 sm:py-3">
                {/* Image */}
                <div className="h-14 w-14 sm:h-16 sm:w-16 shrink-0 overflow-hidden rounded-md border bg-muted">
                  {it.imageUrl ? (
                    <img
                      src={it.imageUrl}
                      alt={it.nameSnapshot}
                      className="h-full w-full object-cover"
                      loading="lazy"
                    />
                  ) : (
                    <div className="h-full w-full" />
                  )}
                </div>

                {/* Main content */}
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  {/* Name + unit price + line total */}
                  <div className="flex items-center gap-3">
                    <div className="min-w-0 flex-1 text-sm font-medium leading-tight wrap-break-word">
                      {it.nameSnapshot}
                    </div>

                    {/* Unit price sits in its own centred cell, set apart from
                        the line total so the two money figures do not read as
                        one block and the hover target is unambiguous. */}
                    <div className="flex w-40 shrink-0 justify-center">
                      {canEdit && onEditPrice ? (
                        <button
                          onClick={() =>
                            onEditPrice({
                              itemId: it.id,
                              itemName: it.nameSnapshot,
                              unitPrice: hasPrice ? unitPrice : null,
                            })
                          }
                          title={
                            hasPrice ? "Edit unit price" : "Set unit price"
                          }
                          className="group flex items-center gap-1.5 rounded-md px-2 py-1 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                        >
                          <span className="font-medium text-foreground whitespace-nowrap">
                            {hasPrice
                              ? money(unitPrice, currency)
                              : "—"}
                          </span>
                          <span className="rounded border px-1 py-0.5 text-[10px] opacity-0 transition-opacity group-hover:opacity-100">
                            {hasPrice ? "edit" : "set"}
                          </span>
                        </button>
                      ) : (
                        <span className="px-2 py-1 text-sm font-medium text-foreground whitespace-nowrap">
                          {hasPrice ? money(unitPrice, currency) : "—"}
                        </span>
                      )}
                    </div>

                    <div className="w-28 shrink-0 text-right text-sm font-bold whitespace-nowrap">
                      {hasPrice ? money(lineTotal, currency) : "—"}
                    </div>
                  </div>

                  {it.variantSnapshot && (
                    <div className="text-xs text-muted-foreground">
                      {it.variantSnapshot}
                    </div>
                  )}

                  {/* Controls */}
                  <div className="mt-2 flex items-center gap-2">
                    <Button
                      size="icon"
                      variant="outline"
                      className="h-8 w-8"
                      disabled={isUpdating || qty <= 1 || !canEdit}
                      onClick={() => onChangeQuantity?.(it.id, qty - 1)}
                    >
                      <Minus className="h-4 w-4" />
                    </Button>

                    {isEditing ? (
                      <Input
                        autoFocus
                        value={draftQty}
                        onChange={(e) => setDraftQty(e.target.value)}
                        onBlur={() => commitQty(it.id, qty)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") commitQty(it.id, qty);
                        }}
                        className="h-8 w-16 text-center"
                        inputMode="numeric"
                        disabled={isUpdating || !canEdit}
                      />
                    ) : (
                      <button
                        className="min-w-12 text-sm font-medium text-center hover:underline"
                        disabled={!canEdit}
                        onClick={() => {
                          setEditingItemId(it.id);
                          setDraftQty(String(qty));
                        }}
                      >
                        {qty}
                      </button>
                    )}

                    <Button
                      size="icon"
                      variant="outline"
                      className="h-8 w-8"
                      disabled={isUpdating || !canEdit}
                      onClick={() => onChangeQuantity?.(it.id, qty + 1)}
                    >
                      <Plus className="h-4 w-4" />
                    </Button>

                    {isUpdating && (
                      <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                    )}

                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-destructive ml-auto"
                      disabled={isUpdating || !canEdit}
                      onClick={() => onRemoveItem?.(it.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}
