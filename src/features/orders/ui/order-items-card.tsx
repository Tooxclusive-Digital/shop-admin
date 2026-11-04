"use client";

import { AppImage } from "@/shared/ui/app-image";
import * as React from "react";
import { Trash2, Minus, Plus, Loader2, PenLine } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { useFormatMoney } from "@/shared/utils/format-money";
import {
  useRemoveOrderItem,
  useUpdateOrderItemQty,
  useRemoveOrderCustomItem,
  useUpdateOrderCustomItem,
} from "../hooks/use-orders";
import { useSession } from "next-auth/react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { toast } from "sonner";
import { EditOrderItemPriceSheet } from "./edit-order-item-price-modal";
import { EditOrderCustomItemSheet } from "./edit-order-custom-item-modal";

type Item = {
  id: string;
  name: string;
  sku?: string | null;
  quantity: number;
  lineTotal?: string | null;
  imageUrl?: string | null;
  unitPrice?: string | number | null;
  isCustom?: boolean;
};

type Props = {
  orderId: string;
  currency?: string;
  items: Item[];
  isLocked?: boolean;
};

export function OrderItemsCard({ orderId, currency, items, isLocked }: Props) {
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const updateQty = useUpdateOrderItemQty(session, axios);
  const removeItem = useRemoveOrderItem(session, axios);
  const removeCustomItem = useRemoveOrderCustomItem(session, axios);
  const updateCustomQty = useUpdateOrderCustomItem(session, axios);
  const { money } = useFormatMoney();

  const [editingItemId, setEditingItemId] = React.useState<string | null>(null);
  const [draftQty, setDraftQty] = React.useState<string>("");
  const [pendingItemId, setPendingItemId] = React.useState<string | null>(null);
  const [editPriceItem, setEditPriceItem] = React.useState<{
    itemId: string;
    itemName: string;
    unitPrice: string | number;
  } | null>(null);
  const [customItemSheet, setCustomItemSheet] = React.useState<
    | {
        itemId: string;
        name: string;
        unitPrice: string | number;
        quantity: number;
      }
    | null
    | "new"
  >(null);

  const count = items?.length ?? 0;

  const handleQtyChange = async (itemId: string, newQty: number) => {
    if (newQty <= 0) return;
    setPendingItemId(itemId);
    try {
      await updateQty.mutateAsync({ orderId, itemId, quantity: newQty });
    } catch (e) {
      toast.error((e as Error).message ?? "Failed to update quantity");
    } finally {
      setPendingItemId(null);
    }
  };

  const commitQty = async (itemId: string, fallbackQty: number) => {
    const parsed = Number(draftQty);
    setEditingItemId(null);
    if (!parsed || parsed <= 0 || parsed === fallbackQty) return;
    await handleQtyChange(itemId, parsed);
  };

  const handleCustomQtyChange = async (itemId: string, newQty: number) => {
    if (newQty <= 0) return;
    setPendingItemId(itemId);
    try {
      await updateCustomQty.mutateAsync({ orderId, itemId, quantity: newQty });
    } catch (e) {
      toast.error((e as Error).message ?? "Failed to update quantity");
    } finally {
      setPendingItemId(null);
    }
  };

  const commitCustomQty = async (itemId: string, fallbackQty: number) => {
    const parsed = Number(draftQty);
    setEditingItemId(null);
    if (!parsed || parsed <= 0 || parsed === fallbackQty) return;
    await handleCustomQtyChange(itemId, parsed);
  };

  const handleRemove = async (itemId: string) => {
    setPendingItemId(itemId);
    try {
      await removeItem.mutateAsync({ orderId, itemId });
      toast.success("Item removed");
    } catch (e) {
      toast.error((e as Error).message ?? "Failed to remove item");
    } finally {
      setPendingItemId(null);
    }
  };

  const handleRemoveCustom = async (itemId: string) => {
    setPendingItemId(itemId);
    try {
      await removeCustomItem.mutateAsync({ orderId, itemId });
      toast.success("Custom item removed");
    } catch (e) {
      toast.error((e as Error).message ?? "Failed to remove item");
    } finally {
      setPendingItemId(null);
    }
  };

  return (
    <section className="rounded-lg border bg-card">
      <div className="flex items-center justify-between border-b px-4 py-3">
        <h3 className="text-sm sm:text-base font-semibold">
          Items <span className="text-muted-foreground">({count})</span>
        </h3>
        {!isLocked && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => setCustomItemSheet("new")}
          >
            Add custom item
          </Button>
        )}
      </div>

      <div className="divide-y">
        {count === 0 ? (
          <div className="p-4 text-sm text-muted-foreground">
            No items found for this order.
          </div>
        ) : (
          items.map((it) => {
            const qty = Number(it.quantity ?? 0);
            const isEditing = editingItemId === it.id;
            const isBusy = pendingItemId === it.id;

            return (
              <div key={it.id} className="flex gap-3 px-4 py-4 sm:py-3">
                {/* Image */}
                <div className="size-13 shrink-0 overflow-hidden rounded-md border bg-muted">
                  {it.imageUrl ? (
                    <AppImage
                      width={52}
                      height={52}
                      src={it.imageUrl}
                      alt={it.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="h-full w-full" />
                  )}
                </div>

                {/* Main content */}
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  {/* Name + price — grid so the price/total columns sit at a
                      fixed x-position across every row, instead of drifting
                      with each row's name length under flex justify-between. */}
                  <div className="grid grid-cols-[minmax(0,1fr)_84px_24px_100px] items-start gap-2">
                    <div className="text-[13.5px] font-medium leading-tight wrap-break-word min-w-0 capitalize">
                      {it.name}
                      {it.isCustom && (
                        <span className="ml-2 align-middle text-[10px] font-medium text-muted-foreground border rounded px-1 py-0.5">
                          Custom
                        </span>
                      )}
                    </div>
                    <div className="text-right text-[13.5px] font-medium tabular-nums text-foreground whitespace-nowrap">
                      {money(it.unitPrice, currency)}
                    </div>
                    <div />
                    <div className="text-right text-[13.5px] font-bold tabular-nums whitespace-nowrap">
                      {money(it.lineTotal, currency)}
                    </div>
                  </div>

                  {/* Quantity controls, straight under the name */}
                  {it.isCustom ? (
                    <div className="flex items-center gap-1">
                      <Button
                        size="icon"
                        variant="outline"
                        className="h-6 w-6"
                        disabled={isBusy || qty <= 1 || isLocked}
                        onClick={() => handleCustomQtyChange(it.id, qty - 1)}
                      >
                        <Minus className="h-3 w-3" />
                      </Button>

                      {isEditing ? (
                        <Input
                          autoFocus
                          value={draftQty}
                          onChange={(e) => setDraftQty(e.target.value)}
                          onBlur={() => commitCustomQty(it.id, qty)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") commitCustomQty(it.id, qty);
                          }}
                          className="h-6 w-14 text-center text-[13.5px]"
                          inputMode="numeric"
                          disabled={isBusy || isLocked}
                        />
                      ) : (
                        <button
                          type="button"
                          className="min-w-6 px-1 text-[13.5px] font-medium text-center enabled:hover:underline disabled:opacity-50"
                          disabled={isBusy || isLocked}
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
                        className="h-6 w-6"
                        disabled={isBusy || isLocked}
                        onClick={() => handleCustomQtyChange(it.id, qty + 1)}
                      >
                        <Plus className="h-3 w-3" />
                      </Button>

                      {isBusy && (
                        <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                      )}

                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 -my-1 ml-auto"
                        disabled={isBusy || isLocked}
                        onClick={() =>
                          setCustomItemSheet({
                            itemId: it.id,
                            name: it.name,
                            unitPrice: it.unitPrice ?? 0,
                            quantity: qty,
                          })
                        }
                      >
                        <PenLine className="h-4 w-4" />
                      </Button>

                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 -my-1 text-destructive"
                        disabled={isBusy || isLocked}
                        onClick={() => handleRemoveCustom(it.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1">
                      <Button
                        size="icon"
                        variant="outline"
                        className="h-6 w-6"
                        disabled={isBusy || qty <= 1 || isLocked}
                        onClick={() => handleQtyChange(it.id, qty - 1)}
                      >
                        <Minus className="h-3 w-3" />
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
                          className="h-6 w-14 text-center text-[13.5px]"
                          inputMode="numeric"
                          disabled={isBusy || isLocked}
                        />
                      ) : (
                        <button
                          type="button"
                          className="min-w-6 px-1 text-[13.5px] font-medium text-center enabled:hover:underline disabled:opacity-50"
                          disabled={isBusy || isLocked}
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
                        className="h-6 w-6"
                        disabled={isBusy || isLocked}
                        onClick={() => handleQtyChange(it.id, qty + 1)}
                      >
                        <Plus className="h-3 w-3" />
                      </Button>

                      {isBusy && (
                        <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                      )}

                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 -my-1 ml-auto"
                        disabled={isBusy || isLocked}
                        onClick={() =>
                          setEditPriceItem({
                            itemId: it.id,
                            itemName: it.name,
                            unitPrice: it.unitPrice ?? 0,
                          })
                        }
                      >
                        <PenLine className="h-4 w-4" />
                      </Button>

                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 -my-1 text-destructive"
                        disabled={isBusy || isLocked}
                        onClick={() => handleRemove(it.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {editPriceItem && (
        <EditOrderItemPriceSheet
          open={!!editPriceItem}
          onClose={() => setEditPriceItem(null)}
          orderId={orderId}
          itemId={editPriceItem.itemId}
          itemName={editPriceItem.itemName}
          currentUnitPrice={editPriceItem.unitPrice}
          currency={currency}
        />
      )}

      {customItemSheet && (
        <EditOrderCustomItemSheet
          open={!!customItemSheet}
          onClose={() => setCustomItemSheet(null)}
          orderId={orderId}
          currency={currency}
          editing={customItemSheet === "new" ? null : customItemSheet}
        />
      )}
    </section>
  );
}
