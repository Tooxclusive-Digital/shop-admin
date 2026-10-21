"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronDown, Package, RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/shared/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";
import { useFormatMoney } from "@/shared/utils/format-money";
import { useDealProducts } from "../hooks/use-pipeline";
import type { DealDetail } from "../types/pipeline.type";
import {
  DealProductsEditor,
  linesFromDeal,
  linesToInput,
  type EditorLine,
} from "./deal-products-editor";

/** Longer lists start folded, so the deal's page isn't all products. */
const OPEN_UP_TO = 3;

/**
 * What the customer wants, priced from the catalogue, with what the store
 * has of each right now. Stock is live; prices stay as they were agreed
 * until someone refreshes them.
 *
 * In the side column, folded to a line (how many, the total, any short
 * on stock) once the list is long: a quote with twenty lines is changed
 * on the quote, not read here every time.
 */
export function DealProductsPanel({ detail }: { detail: DealDetail }) {
  const { deal, products } = detail;
  const { wholeFromMinor } = useFormatMoney();
  const { refreshPrices } = useDealProducts(deal.id);
  const [editing, setEditing] = useState(false);
  const [open, setOpen] = useState(products.length <= OPEN_UP_TO);
  const canEdit = detail.can.update && !deal.archivedAt;
  // With a quote, the quote is the list: its lines flow here, and they're
  // changed on the quote.
  const quote = deal.valueQuote;

  const pricesMoved = products.some(
    (p) =>
      p.currentPriceMinor !== null && p.currentPriceMinor !== p.unitPriceMinor,
  );
  const total = products.reduce((t, p) => t + p.lineTotalMinor, 0);
  const short = products.filter(
    (p) => p.inStock !== null && p.inStock < p.quantity,
  ).length;

  return (
    <section aria-labelledby="deal-products">
      <div className="mb-2 flex items-baseline justify-between">
        <h2
          id="deal-products"
          className="text-xs font-semibold tracking-[0.06em] text-muted-foreground uppercase"
        >
          Products
        </h2>
        {quote ? (
          <Link
            href={`/sales/rfqs/${quote.id}`}
            className="text-[13px] font-semibold text-primary hover:underline"
          >
            Edit on {quote.quoteNumber ?? "the quote"}
          </Link>
        ) : (
          canEdit &&
          products.length > 0 && (
            <button
              type="button"
              onClick={() => setEditing(true)}
              className="text-[13px] font-semibold text-primary hover:underline"
            >
              Edit
            </button>
          )
        )}
      </div>

      {products.length === 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-dashed px-4 py-3.5 text-sm text-muted-foreground">
          <span>
            Nothing picked yet. Add what they want and the deal is priced from
            your catalogue.
          </span>
          {canEdit && (
            <Button variant="outline" onClick={() => setEditing(true)}>
              <Package />
              Add products
            </Button>
          )}
        </div>
      ) : (
        <div className="rounded-[10px] border">
          <button
            type="button"
            aria-expanded={open}
            aria-controls="deal-product-lines"
            onClick={() => setOpen((o) => !o)}
            className={cn(
              "flex w-full items-center gap-2 px-4 py-2.5 text-left text-sm transition-colors hover:bg-muted/50",
              open ? "rounded-t-[10px] border-b" : "rounded-[10px]",
            )}
          >
            <span className="min-w-0 flex-1 truncate">
              <span className="font-medium">
                {products.length}{" "}
                {products.length === 1 ? "product" : "products"}
              </span>
              {short > 0 && (
                <span className="text-amber-700 dark:text-amber-400">
                  {" "}
                  · {short} short on stock
                </span>
              )}
            </span>
            <span className="font-semibold tabular-nums">
              {wholeFromMinor(total, deal.currency)}
            </span>
            <ChevronDown
              aria-hidden
              className={cn(
                "size-4 shrink-0 text-muted-foreground transition-transform",
                open && "rotate-180",
              )}
            />
          </button>
          {open && (
            <ul id="deal-product-lines" className="divide-y">
              {products.map((p) => (
                <li
                  key={p.id}
                  className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-0.5 px-4 py-2.5"
                >
                  <span className="line-clamp-2 text-sm font-medium">
                    {p.name}
                  </span>
                  <span className="text-right text-sm font-semibold tabular-nums">
                    {wholeFromMinor(p.lineTotalMinor, deal.currency)}
                  </span>
                  {/* Price and stock share a line, so the name has the
                      column's width. */}
                  <span className="col-span-2 text-[12.5px] text-muted-foreground">
                    {p.quantity} ×{" "}
                    {wholeFromMinor(p.unitPriceMinor, deal.currency)}
                    {p.sku && ` · ${p.sku}`}
                    {p.inStock === null ? (
                      !p.variantId && " · Not from the catalogue"
                    ) : p.inStock >= p.quantity ? (
                      ` · ${p.inStock} in stock`
                    ) : (
                      <span className="text-amber-700 dark:text-amber-400">
                        {" · "}
                        {p.inStock === 0
                          ? "Out of stock"
                          : `Only ${p.inStock} in stock`}
                      </span>
                    )}
                  </span>
                </li>
              ))}
              {quote && (
                <li className="px-4 py-2 text-[12.5px] text-muted-foreground">
                  The total is before tax; the quote has the rest.
                </li>
              )}
            </ul>
          )}
        </div>
      )}

      {pricesMoved && canEdit && !quote && (
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[13px] text-muted-foreground">
          <span>Catalogue prices have changed since these were added.</span>
          <Button
            variant="ghost"
            onClick={() => refreshPrices.mutate(deal.version)}
            isLoading={refreshPrices.isPending}
          >
            <RefreshCw />
            Refresh prices
          </Button>
        </div>
      )}

      <Dialog open={editing} onOpenChange={setEditing}>
        <DialogContent className="max-w-[640px] bg-background">
          {editing && (
            <EditProducts detail={detail} onDone={() => setEditing(false)} />
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
}

function EditProducts({
  detail,
  onDone,
}: {
  detail: DealDetail;
  onDone: () => void;
}) {
  const { deal } = detail;
  const { replace } = useDealProducts(deal.id);
  const [lines, setLines] = useState<EditorLine[]>(() =>
    linesFromDeal(detail.products),
  );

  return (
    <>
      <DialogHeader>
        <DialogTitle>Products</DialogTitle>
      </DialogHeader>
      <div className="max-h-[60vh] overflow-y-auto pr-1">
        <DealProductsEditor
          storeId={deal.storeId}
          lines={lines}
          onChange={setLines}
          currency={deal.currency}
        />
        {!deal.valueFollowsProducts && (
          <p className="mt-3 text-[13px] text-muted-foreground">
            The deal&apos;s value was typed in, so it stays as it is. Use
            &ldquo;Use the products&apos; total&rdquo; in Details to follow
            these instead.
          </p>
        )}
      </div>
      <DialogFooter>
        <Button variant="clean" onClick={onDone}>
          Cancel
        </Button>
        <Button
          isLoading={replace.isPending}
          onClick={() =>
            replace.mutate(
              { version: deal.version, items: linesToInput(lines) },
              { onSuccess: onDone },
            )
          }
        >
          Save
        </Button>
      </DialogFooter>
    </>
  );
}
