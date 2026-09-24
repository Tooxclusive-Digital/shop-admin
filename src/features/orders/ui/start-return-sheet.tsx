"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetFooter,
} from "@/shared/ui/sheet";
import { ScrollArea } from "@/shared/ui/scroll-area";
import { Button } from "@/shared/ui/button";
import { Checkbox } from "@/shared/ui/checkbox";
import { Input } from "@/shared/ui/input";
import { Textarea } from "@/shared/ui/textarea";
import { Package, Minus, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { useFormatMoney } from "@/shared/utils/format-money";
import { useSession } from "next-auth/react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useRequestReturn } from "../hooks/use-returns";
import type { OrderItem } from "../types/order.type";

type ReturnableLine = OrderItem & { remaining: number };

type Props = {
  open: boolean;
  onClose: () => void;
  orderId: string;
  items: OrderItem[];
  currency?: string;
};

/**
 * Step 1 of the returns flow (docs/pos-gaps/refund-plan.md Phase 4) —
 * pick which lines are coming back and how many, log the return as
 * 'requested'. What happens to each line (restock/refund/exchange) is
 * decided later, in ProcessReturnSheet, once the items are actually
 * back in hand.
 *
 * Modeled on VariantPickerSheet's shape (header/list/footer, qty
 * stepper), but the data source is this order's own lines capped at
 * their remaining returnable quantity, not a catalog search — a
 * materially different picker, not a config of the shared one.
 */
export function StartReturnSheet({
  open,
  onClose,
  orderId,
  items,
  currency,
}: Props) {
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const requestReturn = useRequestReturn(session, axios);
  const { money } = useFormatMoney();

  const [selected, setSelected] = useState<
    Record<string, { quantity: number; reason: string }>
  >({});
  const [reason, setReason] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);

  // Already-refunded lines are gone entirely; already-returned-but-not-
  // yet-refunded units (an open return elsewhere) are excluded via
  // remaining — a unit claimed by one return can't be claimed by
  // another until that return is declined/cancelled (see returns.service.ts).
  const returnable: ReturnableLine[] = useMemo(
    () =>
      items
        .filter((it) => !it.isCustom) // custom lines aren't returnable stock
        .map((it) => {
          const returned = Number(it.returnedQuantity ?? 0);
          const remaining = Number(it.quantity ?? 0) - returned;
          return { ...it, remaining };
        })
        .filter((it) => it.remaining > 0),
    [items],
  );

  const reset = () => {
    setSelected({});
    setReason("");
    setNote("");
    setError(null);
  };

  useEffect(() => {
    if (!open) reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const toggle = (line: ReturnableLine) => {
    setError(null);
    setSelected((prev) => {
      if (prev[line.id]) {
        const next = { ...prev };
        delete next[line.id];
        return next;
      }
      return { ...prev, [line.id]: { quantity: 1, reason: "" } };
    });
  };

  const setQty = (lineId: string, qty: number, max: number) => {
    if (qty <= 0) {
      setSelected((prev) => {
        const next = { ...prev };
        delete next[lineId];
        return next;
      });
      return;
    }
    setSelected((prev) => ({
      ...prev,
      [lineId]: { ...prev[lineId], quantity: Math.min(qty, max) },
    }));
  };

  const setLineReason = (lineId: string, lineReason: string) => {
    setSelected((prev) => ({
      ...prev,
      [lineId]: { ...prev[lineId], reason: lineReason },
    }));
  };

  const selectedIds = Object.keys(selected);
  const totalUnits = Object.values(selected).reduce(
    (s, v) => s + v.quantity,
    0,
  );

  const handleOpenChange = (next: boolean) => {
    if (!next) {
      reset();
      onClose();
    }
  };

  const handleSubmit = () => {
    if (selectedIds.length === 0) {
      setError("Select at least one item to return");
      return;
    }
    if (!reason.trim()) {
      setError("A reason is required");
      return;
    }
    setError(null);

    requestReturn.mutate(
      {
        orderId,
        input: {
          items: selectedIds.map((orderItemId) => ({
            orderItemId,
            quantity: selected[orderItemId].quantity,
            reason: selected[orderItemId].reason.trim() || undefined,
          })),
          reason: reason.trim(),
          note: note.trim() || undefined,
        },
      },
      {
        onSuccess: () => {
          reset();
          onClose();
        },
        onError: (err) => setError((err as Error).message),
      },
    );
  };

  return (
    <Sheet open={open} onOpenChange={handleOpenChange}>
      <SheetContent className="flex h-full w-full flex-col gap-0 bg-white p-0 sm:max-w-[550px]">
        <SheetHeader className="px-4 pt-6 pb-4 border-b shrink-0">
          <SheetTitle>Start a return</SheetTitle>
          <SheetDescription>
            Pick which items are coming back. You&apos;ll decide what happens
            to each — restock, refund or exchange — once you&apos;ve
            inspected them.
          </SheetDescription>
        </SheetHeader>

        <ScrollArea className="min-h-0 min-w-0 flex-1">
          <div className="min-w-0 space-y-2 p-4">
            {returnable.length === 0 ? (
              <div className="flex flex-col items-center gap-2 py-14">
                <Package className="h-8 w-8 text-muted-foreground/30" />
                <p className="text-sm text-muted-foreground">
                  Nothing on this order is returnable — every line has
                  already been fully returned.
                </p>
              </div>
            ) : (
              returnable.map((line) => {
                const isSelected = !!selected[line.id];
                const qty = selected[line.id]?.quantity ?? 0;

                return (
                  <div
                    key={line.id}
                    className={cn(
                      "rounded-lg border p-3 transition-colors",
                      isSelected
                        ? "border-primary bg-primary/5"
                        : "border-border bg-muted/30",
                    )}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <Checkbox
                        checked={isSelected}
                        onCheckedChange={() => toggle(line)}
                        className="shrink-0"
                      />

                      <button
                        type="button"
                        onClick={() => toggle(line)}
                        className="min-w-0 flex-1 text-left"
                      >
                        <p className="text-sm font-medium leading-tight truncate">
                          {line.name}
                        </p>
                        <p className="mt-0.5 text-xs text-muted-foreground truncate">
                          {line.sku ? `${line.sku} · ` : ""}
                          {line.remaining} of {line.quantity} returnable
                          {" · "}
                          {money(line.unitPrice, currency)} each
                        </p>
                      </button>

                      {isSelected && (
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              setQty(line.id, qty - 1, line.remaining)
                            }
                            className="h-7 w-7 rounded-md border flex items-center justify-center hover:bg-muted transition-colors"
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <span className="w-8 text-center text-sm font-medium tabular-nums">
                            {qty}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setQty(line.id, qty + 1, line.remaining)
                            }
                            disabled={qty >= line.remaining}
                            className="h-7 w-7 rounded-md border flex items-center justify-center hover:bg-muted transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>
                      )}
                    </div>

                    {isSelected && (
                      <Input
                        placeholder="Reason for this line (optional — overrides the return's reason)"
                        value={selected[line.id]?.reason ?? ""}
                        onChange={(e) => setLineReason(line.id, e.target.value)}
                        className="mt-2 h-8 text-xs"
                      />
                    )}
                  </div>
                );
              })
            )}
          </div>
        </ScrollArea>

        <div className="px-4 py-3 border-t shrink-0 space-y-3">
          <div>
            <label className="text-xs font-medium text-muted-foreground">
              Reason
            </label>
            <Input
              placeholder="e.g. Customer changed their mind, wrong size…"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="mt-1"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-muted-foreground">
              Note <span className="font-normal">(optional)</span>
            </label>
            <Textarea
              placeholder="Anything else worth recording about this return"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="mt-1"
              rows={2}
            />
          </div>
        </div>

        <SheetFooter className="px-4 py-4 border-t shrink-0 flex-row items-center gap-2">
          {error ? (
            <p className="flex-1 text-xs text-destructive">{error}</p>
          ) : selectedIds.length > 0 ? (
            <p className="flex-1 text-xs text-muted-foreground">
              {selectedIds.length} line{selectedIds.length !== 1 ? "s" : ""} ·{" "}
              {totalUnits} unit{totalUnits !== 1 ? "s" : ""}
            </p>
          ) : (
            <div className="flex-1" />
          )}
          <div className="flex gap-2">
            <Button
              type="button"
              variant="clean"
              onClick={() => {
                reset();
                onClose();
              }}
              disabled={requestReturn.isPending}
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={handleSubmit}
              isLoading={requestReturn.isPending}
              disabled={selectedIds.length === 0 || requestReturn.isPending}
            >
              Start return
            </Button>
          </div>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
