"use client";

import { useState } from "react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Button } from "@/shared/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";
import { useFormatMoney } from "@/shared/utils/format-money";
import { useAttachableQuotes, useAttachDealQuote } from "../hooks/use-pipeline";
import { formatDay, lagosDayOf } from "../utils/follow-up-dates";

/** "partially_paid" → "Partially paid". */
const words = (status: string) => {
  const s = status.replace(/_/g, " ");
  return s.charAt(0).toUpperCase() + s.slice(1);
};

/**
 * Adds one of the customer's existing quotes to the deal: one made on
 * the Quotes page, or before the deal was. The deal takes its products
 * and total, and moves on if the quote is already further along; both
 * are said before anything changes, so nobody adds the wrong one.
 */
export function AttachQuoteDialog({
  dealId,
  customerName,
  open,
  onOpenChange,
}: {
  dealId: string;
  customerName: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { wholeFromMinor } = useFormatMoney();
  const list = useAttachableQuotes(dealId, open);
  const attach = useAttachDealQuote(dealId);
  const [picked, setPicked] = useState<string | null>(null);
  const quotes = list.data ?? [];
  const choice = quotes.find((q) => q.id === picked) ?? null;

  const close = () => {
    onOpenChange(false);
    setPicked(null);
  };

  const add = () => {
    if (!choice) return;
    attach.mutate(choice.id, {
      onSuccess: ({ movedTo }) => {
        const name = choice.quoteNumber ?? "The quote";
        toast.success(
          movedTo
            ? `${name} added. The deal moved to ${movedTo}.`
            : `${name} added to the deal.`,
        );
        close();
      },
    });
  };

  return (
    <Dialog open={open} onOpenChange={(o) => (o ? onOpenChange(o) : close())}>
      <DialogContent className="max-w-[480px] bg-background">
        <DialogHeader>
          <DialogTitle>Add an existing quote</DialogTitle>
          <DialogDescription>
            {customerName}&apos;s quotes from this store that aren&apos;t on a
            deal yet. The deal takes the quote&apos;s products and total.
          </DialogDescription>
        </DialogHeader>

        <div className="mt-4">
          {list.isPending ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              Loading quotes…
            </p>
          ) : !quotes.length ? (
            <p className="rounded-[10px] border border-dashed px-4 py-5 text-sm text-muted-foreground">
              No other quotes for {customerName} yet. Quotes made for them on
              the Quotes page show up here.
            </p>
          ) : (
            <div
              role="radiogroup"
              aria-label="Quotes"
              className="max-h-[320px] divide-y overflow-y-auto rounded-[10px] border"
            >
              {quotes.map((q) => {
                const on = q.id === picked;
                return (
                  <button
                    key={q.id}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    onClick={() => setPicked(q.id)}
                    className={cn(
                      "flex w-full items-center gap-3 px-3.5 py-3 text-left text-sm transition-colors",
                      on ? "bg-primary/5" : "hover:bg-muted/60",
                    )}
                  >
                    <span
                      aria-hidden
                      className={cn(
                        "inline-flex size-[18px] shrink-0 items-center justify-center rounded-full",
                        on
                          ? "bg-primary"
                          : "border-[1.5px] border-input bg-background",
                      )}
                    >
                      {on && <span className="size-2 rounded-full bg-white" />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold">
                        {q.quoteNumber ?? "Quote"}
                      </span>
                      <span className="block text-[13.5px] text-muted-foreground">
                        {q.sentAt
                          ? `Sent ${formatDay(lagosDayOf(q.sentAt))}`
                          : words(q.status)}{" "}
                        · made {formatDay(lagosDayOf(q.createdAt))}
                      </span>
                    </span>
                    <span className="shrink-0 tabular-nums">
                      {wholeFromMinor(q.totalMinor, q.currency)}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
          {choice?.moveTo && (
            <p className="mt-3 text-[14px] text-muted-foreground">
              {choice.quoteNumber ?? "This quote"} is already further along, so
              the deal moves to{" "}
              <span className="font-semibold text-foreground">
                {choice.moveTo}
              </span>
              .
            </p>
          )}
        </div>

        <DialogFooter className="mt-5">
          <Button type="button" variant="clean" onClick={close}>
            Cancel
          </Button>
          <Button
            type="button"
            disabled={!choice}
            isLoading={attach.isPending}
            onClick={add}
          >
            Add quote
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
