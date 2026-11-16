"use client";

import { useState } from "react";
import { PiPauseCircle, PiTrash } from "react-icons/pi";
import { Button } from "@/shared/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/ui/popover";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/shared/ui/alert-dialog";
import { useFormatMoney } from "@/shared/utils/format-money";
import type { POSParkedSale } from "../types/pos.type";

/** "14:32" today, "26 Oct, 14:32" before then: a parked sale is known by
 * when it was put aside, and the list outlives the day it was made. */
function parkedAtLabel(ts: number) {
  const d = new Date(ts);
  const time = d.toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
  });
  if (d.toDateString() === new Date().toDateString()) return time;
  const day = d.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
  });
  return `${day}, ${time}`;
}

// customerLabel is null both for a walk-in and for a customer whose
// details hadn't loaded when the sale was held.
const saleName = (sale: POSParkedSale) =>
  sale.customerLabel ?? (sale.customerId ? "Customer" : "Walk-in");

const itemCount = (sale: POSParkedSale) =>
  sale.cart.reduce((n, l) => n + l.quantity, 0) +
  sale.customItems.reduce((n, c) => n + c.quantity, 0);

/**
 * The till's parked sales, opened from the toolbar. Hidden while there
 * are none: the way back to a sale only needs to exist once one has
 * been put aside, and Hold in the cart is how that happens.
 */
export function ParkedSalesMenu({
  parked,
  currency,
  onResume,
  onDiscard,
}: {
  parked: POSParkedSale[];
  currency: string;
  onResume: (sale: POSParkedSale) => void;
  onDiscard: (id: string) => void;
}) {
  const { money } = useFormatMoney();
  const [open, setOpen] = useState(false);
  const [discarding, setDiscarding] = useState<POSParkedSale | null>(null);

  if (parked.length === 0) return null;

  return (
    <>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="outline"
            className="shrink-0"
            data-tour="till-parked"
          >
            <PiPauseCircle />
            Parked Sales ({parked.length})
          </Button>
        </PopoverTrigger>
        <PopoverContent align="end" className="w-80 p-1">
          <p className="px-2.5 pb-1 pt-1.5 text-xs text-muted-foreground">
            Pick a sale to resume it.
          </p>
          <ul className="max-h-96 overflow-y-auto">
            {parked.map((sale) => {
              const count = itemCount(sale);
              return (
                <li
                  key={sale.id}
                  className="flex items-center rounded-md hover:bg-muted"
                >
                  <button
                    type="button"
                    data-tour="till-parked-sale"
                    onClick={() => {
                      setOpen(false);
                      onResume(sale);
                    }}
                    className="flex min-w-0 flex-1 items-center gap-3 px-2.5 py-2 text-left"
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">
                        {saleName(sale)}
                      </span>
                      <span className="block text-xs text-muted-foreground">
                        {count} item{count !== 1 ? "s" : ""} ·{" "}
                        {parkedAtLabel(sale.parkedAt)}
                      </span>
                    </span>
                    <span className="shrink-0 text-sm font-semibold">
                      {money(sale.total, currency)}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setOpen(false);
                      setDiscarding(sale);
                    }}
                    aria-label={`Discard parked sale: ${saleName(sale)}`}
                    className="self-stretch px-2.5 text-muted-foreground hover:text-destructive"
                  >
                    <PiTrash size={14} />
                  </button>
                </li>
              );
            })}
          </ul>
        </PopoverContent>
      </Popover>

      <AlertDialog
        open={!!discarding}
        onOpenChange={(next) => !next && setDiscarding(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Discard this parked sale?</AlertDialogTitle>
            <AlertDialogDescription>
              {discarding &&
                `${saleName(discarding)}, ${money(discarding.total, currency)}. `}
              This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-white hover:bg-destructive/90"
              onClick={() => {
                if (discarding) onDiscard(discarding.id);
                setDiscarding(null);
              }}
            >
              Discard
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
