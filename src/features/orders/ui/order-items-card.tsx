"use client";

import { AppImage } from "@/shared/ui/app-image";
import * as React from "react";
import { Trash2, Minus, Plus, Loader2, PenLine, Undo2 } from "lucide-react";
import { cn } from "@/lib/utils";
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
import { ConfirmOrderActionDialog } from "./confirm-order-action-dialog";
import { BundlePicks, bundlePicksOf } from "./bundle-picks";
import {
  BelowPaidError,
  OrderWillOweError,
  type PaidEditFlags,
} from "../lib/below-paid";

type Item = {
  id: string;
  name: string;
  sku?: string | null;
  quantity: number;
  lineTotal?: string | null;
  imageUrl?: string | null;
  unitPrice?: string | number | null;
  isCustom?: boolean;
  metadata?: unknown;
  /** Units brought back on a return, and units refunded (money or store
   * credit). The line stays on the order: it was sold. */
  returnedQuantity?: number | null;
  refundedQuantity?: number | null;
};

type Props = {
  orderId: string;
  currency?: string;
  items: Item[];
  isLocked?: boolean;
  /** A paid order: items can still come off (or down), with their value
   * kept as the customer's store credit, or go up, with the order going
   * back to awaiting payment for the difference. */
  paid?: boolean;
  hasCustomer?: boolean;
};

/** A confirmation before an edit is retried with what follows accepted:
 * the difference kept as store credit, or the order owing more. */
type PaidEditAsk = {
  title: string;
  description: string;
  confirmLabel: string;
  run: () => Promise<unknown>;
  /** Shown once it's done. */
  done?: string;
};

type EditCall = (flags: PaidEditFlags) => Promise<unknown>;

/** Units brought back on a return, or refunded, under an item's name. */
function BackNote({
  returned,
  refunded,
}: {
  returned: number;
  refunded: number;
}) {
  if (returned <= 0 && refunded <= 0) return null;
  return (
    <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
      <Undo2 className="size-3.5 shrink-0" aria-hidden />
      {[
        returned > 0 && `${returned} returned`,
        refunded > 0 && `${refunded} refunded`,
      ]
        .filter(Boolean)
        .join(" · ")}
    </div>
  );
}

function CustomTag() {
  return (
    <span className="ml-2 align-middle text-[11px] font-medium text-muted-foreground border rounded px-1 py-0.5">
      Custom
    </span>
  );
}

/**
 * An item on an order that can't change any more: quantity first, one line,
 * so a long order stays short. More than one is in bold, and only then is
 * the price of one shown, since otherwise it repeats the total.
 */
function SettledItemRow({
  item,
  currency,
  qtyWidth,
}: {
  item: Item;
  currency?: string;
  /** The same on every row, so the names line up. */
  qtyWidth: string;
}) {
  const { money } = useFormatMoney();
  const qty = Number(item.quantity ?? 0);
  const returned = Number(item.returnedQuantity ?? 0);
  const refunded = Number(item.refundedQuantity ?? 0);
  const allBack = qty > 0 && Math.max(returned, refunded) >= qty;
  const unitPrice = money(item.unitPrice, currency);
  const total = money(item.lineTotal, currency);

  return (
    <div
      className={cn(
        "flex items-start gap-2.5 px-5 py-1.5 text-[14.5px]",
        allBack && "opacity-60",
      )}
    >
      <div
        className={cn(
          "shrink-0 whitespace-nowrap leading-6 tabular-nums",
          qty > 1 ? "font-semibold" : "text-muted-foreground",
        )}
        style={{ width: qtyWidth }}
      >
        <span className="sr-only">Quantity </span>
        {qty} <span aria-hidden>×</span>
      </div>

      <div className="size-6 shrink-0 overflow-hidden rounded-[5px] border bg-muted">
        {item.imageUrl && (
          <AppImage
            width={24}
            height={24}
            src={item.imageUrl}
            alt=""
            className="h-full w-full object-cover"
          />
        )}
      </div>

      <div className="min-w-0 flex-1 space-y-0.5 py-0.5">
        <div className="font-medium leading-5 wrap-break-word capitalize">
          {item.name}
          {item.isCustom && <CustomTag />}
        </div>
        <BundlePicks metadata={item.metadata} />
        <BackNote returned={returned} refunded={refunded} />
      </div>

      {(qty > 1 || unitPrice !== total) && (
        <div className="hidden shrink-0 text-[13px] leading-6 tabular-nums text-muted-foreground whitespace-nowrap sm:block">
          {unitPrice}
          {qty > 1 && " each"}
        </div>
      )}
      <div className="shrink-0 text-right font-semibold leading-6 tabular-nums whitespace-nowrap sm:w-28">
        {total}
      </div>
    </div>
  );
}

export function OrderItemsCard({
  orderId,
  currency,
  items,
  isLocked,
  paid = false,
  hasCustomer = false,
}: Props) {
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

  const [ask, setAsk] = React.useState<PaidEditAsk | null>(null);
  const [askBusy, setAskBusy] = React.useState(false);
  const [askError, setAskError] = React.useState<string | null>(null);

  const count = items?.length ?? 0;
  // A paid order can still change quantity and items: what comes off is
  // kept as credit, what goes on is owed. Prices stay as they were paid.
  const qtyLocked = isLocked && !paid;

  const credited = (res: unknown) => {
    const minor = Number(
      (res as { creditedMinor?: number })?.creditedMinor ?? 0,
    );
    if (minor > 0) {
      toast.success(`${money(minor / 100, currency)} kept as store credit`);
    }
  };

  /**
   * Runs an edit that lowers the order. On a paid order it asks first,
   * since what comes off is kept as the customer's store credit. Otherwise
   * it goes ahead, and asks only if it would take the order below what's
   * been paid.
   */
  const lower = async (
    it: Item,
    what: string,
    valueMajor: number,
    call: EditCall,
    done: string,
  ) => {
    if (paid) {
      if (!hasCustomer) {
        toast.error(
          "Add a customer to this order first: what comes off a paid order is kept as their store credit.",
        );
        return;
      }
      setAskError(null);
      setAsk({
        title: `Take ${what} off this paid order?`,
        description: `${money(valueMajor, currency)} goes on the customer's store credit to spend next time, and the order's total drops to match. No money is paid back.`,
        confirmLabel: "Keep as store credit",
        run: () => call({ keepExtraAsCredit: true }),
      });
      return;
    }
    setPendingItemId(it.id);
    try {
      credited(await call({}));
      toast.success(done);
    } catch (e) {
      if (e instanceof BelowPaidError) {
        setAskError(null);
        setAsk({
          title: "Keep the difference as store credit?",
          description: hasCustomer
            ? `That takes the order to ${money(e.totalMinor / 100, currency)}, below the ${money(e.paidMinor / 100, currency)} already paid. The ${money(e.extraMinor / 100, currency)} difference goes on the customer's store credit to spend next time.`
            : `That takes the order below the ${money(e.paidMinor / 100, currency)} already paid. Add a customer to this order to keep the ${money(e.extraMinor / 100, currency)} difference as their store credit.`,
          confirmLabel: "Keep as store credit",
          run: () => call({ keepExtraAsCredit: true }),
        });
      } else {
        toast.error((e as Error).message ?? "Couldn't change the item");
      }
    } finally {
      setPendingItemId(null);
    }
  };

  /** Asks before a paid order goes back to awaiting payment for what an
   * edit adds, with the amounts the server worked out. */
  const askToOwe = (
    e: OrderWillOweError,
    what: string,
    run: () => Promise<unknown>,
  ) => {
    setAskError(null);
    setAsk({
      title: `Add ${what} to this paid order?`,
      description: `The order goes to ${money(e.totalMinor / 100, currency)}, above the ${money(e.paidMinor / 100, currency)} already paid, so it goes back to awaiting payment for the ${money(e.owedMinor / 100, currency)} difference. Take it with Record Payment: store credit, cash or any other way.`,
      confirmLabel: "Add to order",
      run,
      done: `Order now owes ${money(e.owedMinor / 100, currency)}`,
    });
  };

  /**
   * Runs an edit that raises the order. On a paid order the server refuses
   * it with what would be owed, and it's asked before going ahead.
   */
  const raise = async (
    it: Item,
    what: string,
    call: EditCall,
    done: string,
  ) => {
    setPendingItemId(it.id);
    try {
      await call({});
      toast.success(done);
    } catch (e) {
      if (e instanceof OrderWillOweError) {
        askToOwe(e, what, () => call({ acceptOwing: true }));
      } else {
        toast.error((e as Error).message ?? "Couldn't change the item");
      }
    } finally {
      setPendingItemId(null);
    }
  };

  const unit = (it: Item) => Number(it.unitPrice ?? 0);

  // Room for the longest quantity on the order, plus " ×".
  const qtyDigits = Math.max(
    1,
    ...(items ?? []).map((it) => String(Number(it.quantity ?? 0)).length),
  );

  const handleQtyChange = async (it: Item, newQty: number) => {
    if (newQty <= 0) return;
    const qty = Number(it.quantity ?? 0);
    const call: EditCall = (flags) =>
      updateQty.mutateAsync({
        orderId,
        itemId: it.id,
        quantity: newQty,
        ...flags,
      });
    if (newQty < qty) {
      return lower(
        it,
        `${qty - newQty} × ${it.name}`,
        unit(it) * (qty - newQty),
        call,
        "Quantity updated",
      );
    }
    return raise(it, `${newQty - qty} × ${it.name}`, call, "Quantity updated");
  };

  const commitQty = async (it: Item, fallbackQty: number) => {
    const parsed = Number(draftQty);
    setEditingItemId(null);
    if (!parsed || parsed <= 0 || parsed === fallbackQty) return;
    await handleQtyChange(it, parsed);
  };

  const handleCustomQtyChange = async (it: Item, newQty: number) => {
    if (newQty <= 0) return;
    const qty = Number(it.quantity ?? 0);
    const call: EditCall = (flags) =>
      updateCustomQty.mutateAsync({
        orderId,
        itemId: it.id,
        quantity: newQty,
        ...flags,
      });
    if (newQty < qty) {
      return lower(
        it,
        `${qty - newQty} × ${it.name}`,
        unit(it) * (qty - newQty),
        call,
        "Quantity updated",
      );
    }
    return raise(it, `${newQty - qty} × ${it.name}`, call, "Quantity updated");
  };

  const commitCustomQty = async (it: Item, fallbackQty: number) => {
    const parsed = Number(draftQty);
    setEditingItemId(null);
    if (!parsed || parsed <= 0 || parsed === fallbackQty) return;
    await handleCustomQtyChange(it, parsed);
  };

  const handleRemove = (it: Item) =>
    lower(
      it,
      it.name,
      Number(it.lineTotal ?? 0),
      (flags) => removeItem.mutateAsync({ orderId, itemId: it.id, ...flags }),
      "Item removed",
    );

  const handleRemoveCustom = (it: Item) =>
    lower(
      it,
      it.name,
      Number(it.lineTotal ?? 0),
      (flags) =>
        removeCustomItem.mutateAsync({ orderId, itemId: it.id, ...flags }),
      "Custom item removed",
    );

  return (
    <section className="border-t">
      {/* Nothing to add once it is settled: the rows speak for themselves. */}
      {!qtyLocked && (
        <div className="flex items-center justify-between px-5 pt-4">
          <h3 className="text-sm sm:text-base font-semibold">
            Items <span className="text-muted-foreground">({count})</span>
          </h3>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setCustomItemSheet("new")}
          >
            Add custom item
          </Button>
        </div>
      )}

      <div className="divide-y">
        {count === 0 ? (
          <div className="px-5 py-4 text-sm text-muted-foreground">
            No items found for this order.
          </div>
        ) : qtyLocked ? (
          items.map((it) => (
            <SettledItemRow
              key={it.id}
              item={it}
              currency={currency}
              qtyWidth={`${qtyDigits + 2}ch`}
            />
          ))
        ) : (
          items.map((it) => {
            const qty = Number(it.quantity ?? 0);
            const isEditing = editingItemId === it.id;
            const isBusy = pendingItemId === it.id;
            // A bundle's quantity changes by removing and re-adding it.
            const isBundle = bundlePicksOf(it.metadata).length > 0;
            const returned = Number(it.returnedQuantity ?? 0);
            const refunded = Number(it.refundedQuantity ?? 0);
            const allBack = qty > 0 && Math.max(returned, refunded) >= qty;

            return (
              <div
                key={it.id}
                className={cn("flex gap-4 px-5 py-4", allBack && "opacity-60")}
              >
                {/* Image */}
                <div className="size-14 shrink-0 overflow-hidden rounded-md border bg-muted">
                  {it.imageUrl ? (
                    <AppImage
                      width={56}
                      height={56}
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
                      with each row's name length under flex justify-between.
                      A phone has room for the line total only. */}
                  <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2 sm:grid-cols-[minmax(0,1fr)_84px_24px_100px]">
                    <div className="text-[14.5px] font-medium leading-tight wrap-break-word min-w-0 capitalize">
                      {it.name}
                      {it.isCustom && <CustomTag />}
                    </div>
                    <div className="hidden text-right text-[14.5px] tabular-nums text-muted-foreground whitespace-nowrap sm:block">
                      {money(it.unitPrice, currency)}
                    </div>
                    <div className="hidden sm:block" />
                    <div className="text-right text-[14.5px] font-semibold tabular-nums whitespace-nowrap">
                      {money(it.lineTotal, currency)}
                    </div>
                  </div>

                  <BundlePicks metadata={it.metadata} />

                  <BackNote returned={returned} refunded={refunded} />

                  {/* Quantity controls, straight under the name */}
                  {it.isCustom ? (
                    <div className="flex items-center gap-1">
                      <Button
                        size="icon"
                        variant="outline"
                        className="h-6 w-6"
                        disabled={isBusy || qty <= 1 || qtyLocked}
                        onClick={() => handleCustomQtyChange(it, qty - 1)}
                      >
                        <Minus className="h-3 w-3" />
                      </Button>

                      {isEditing ? (
                        <Input
                          autoFocus
                          value={draftQty}
                          onChange={(e) => setDraftQty(e.target.value)}
                          onBlur={() => commitCustomQty(it, qty)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") commitCustomQty(it, qty);
                          }}
                          className="h-6 w-14 text-center text-[14.5px]"
                          inputMode="numeric"
                          disabled={isBusy || qtyLocked}
                        />
                      ) : (
                        <button
                          type="button"
                          className="min-w-6 px-1 text-[14.5px] font-medium text-center enabled:hover:underline disabled:opacity-50"
                          disabled={isBusy || qtyLocked}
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
                        disabled={isBusy || qtyLocked}
                        onClick={() => handleCustomQtyChange(it, qty + 1)}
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
                        disabled={isBusy || qtyLocked}
                        onClick={() => handleRemoveCustom(it)}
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
                        disabled={isBusy || qty <= 1 || qtyLocked || isBundle}
                        onClick={() => handleQtyChange(it, qty - 1)}
                      >
                        <Minus className="h-3 w-3" />
                      </Button>

                      {isEditing ? (
                        <Input
                          autoFocus
                          value={draftQty}
                          onChange={(e) => setDraftQty(e.target.value)}
                          onBlur={() => commitQty(it, qty)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") commitQty(it, qty);
                          }}
                          className="h-6 w-14 text-center text-[14.5px]"
                          inputMode="numeric"
                          disabled={isBusy || qtyLocked || isBundle}
                        />
                      ) : (
                        <button
                          type="button"
                          className="min-w-6 px-1 text-[14.5px] font-medium text-center enabled:hover:underline disabled:opacity-50"
                          disabled={isBusy || qtyLocked || isBundle}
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
                        disabled={isBusy || qtyLocked || isBundle}
                        onClick={() => handleQtyChange(it, qty + 1)}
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
                        disabled={isBusy || qtyLocked}
                        onClick={() => handleRemove(it)}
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
          onWillOwe={(e, name, run) => askToOwe(e, name, run)}
        />
      )}

      <ConfirmOrderActionDialog
        open={!!ask}
        onOpenChange={(open) => {
          if (!open && !askBusy) setAsk(null);
        }}
        title={ask?.title ?? ""}
        description={ask?.description ?? ""}
        confirmLabel={ask?.confirmLabel ?? ""}
        isLoading={askBusy}
        error={askError}
        onConfirm={async () => {
          if (!ask) return;
          setAskBusy(true);
          setAskError(null);
          try {
            credited(await ask.run());
            if (ask.done) toast.success(ask.done);
            setAsk(null);
          } catch (e) {
            setAskError((e as Error).message ?? "Couldn't change the order.");
          } finally {
            setAskBusy(false);
          }
        }}
      />
    </section>
  );
}
