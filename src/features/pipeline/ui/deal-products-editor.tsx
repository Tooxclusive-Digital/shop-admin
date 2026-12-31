"use client";

import { useState } from "react";
import { Minus, Package, PenLine, Plus, Search, X } from "lucide-react";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
} from "@/shared/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/ui/popover";
import { cn } from "@/lib/utils";
import { useFormatMoney } from "@/shared/utils/format-money";
import { useVariantSearch } from "@/shared/hooks/use-variant-search";
import type { DealProduct, DealProductInput } from "../types/pipeline.type";

export type EditorLine = {
  key: string;
  variantId: string | null;
  name: string;
  sku: string | null;
  quantity: number;
  /** Minor units. Catalogue lines start at today's price; editable. */
  unitPriceMinor: number;
  inStock: number | null;
};

export function linesFromDeal(products: DealProduct[]): EditorLine[] {
  return products.map((p) => ({
    key: p.id,
    variantId: p.variantId,
    name: p.name,
    sku: p.sku,
    quantity: p.quantity,
    unitPriceMinor: p.unitPriceMinor,
    inStock: p.inStock,
  }));
}

/**
 * Every line goes with its price, so editing a deal never quietly moves a
 * price that was already agreed; "Refresh prices" is the way to do that.
 */
export function linesToInput(lines: EditorLine[]): DealProductInput[] {
  return lines
    .filter((l) => l.variantId || l.name.trim())
    .map((l) =>
      l.variantId
        ? {
            variantId: l.variantId,
            quantity: l.quantity,
            unitPriceMinor: l.unitPriceMinor,
          }
        : {
            name: l.name.trim(),
            quantity: l.quantity,
            unitPriceMinor: l.unitPriceMinor,
          },
    );
}

export const editorTotal = (lines: EditorLine[]) =>
  lines.reduce((t, l) => t + l.quantity * l.unitPriceMinor, 0);

const variantName = (productName: string | null, title: string | null) => {
  const product = productName?.trim() || "Product";
  const variant = title?.trim();
  if (!variant || variant === product || /^default( title)?$/i.test(variant)) {
    return product;
  }
  return `${product} — ${variant}`;
};

type Props = {
  storeId: string;
  lines: EditorLine[];
  onChange: (lines: EditorLine[]) => void;
  currency?: string;
  disabled?: boolean;
};

/**
 * What the customer wants, from the store's catalogue (with stock and
 * today's price) or written in for anything that isn't in it.
 */
export function DealProductsEditor({
  storeId,
  lines,
  onChange,
  currency,
  disabled,
}: Props) {
  const { wholeFromMinor, symbol } = useFormatMoney();
  const [open, setOpen] = useState(false);
  const search = useVariantSearch(storeId, false);

  const update = (key: string, patch: Partial<EditorLine>) =>
    onChange(lines.map((l) => (l.key === key ? { ...l, ...patch } : l)));
  const remove = (key: string) => onChange(lines.filter((l) => l.key !== key));

  const addVariant = (opt: (typeof search.options)[number]) => {
    const existing = lines.find((l) => l.variantId === opt.id);
    if (existing) {
      update(existing.key, { quantity: existing.quantity + 1 });
    } else {
      onChange([
        ...lines,
        {
          key: crypto.randomUUID(),
          variantId: opt.id,
          name: variantName(opt.productName, opt.title),
          sku: opt.sku,
          quantity: 1,
          unitPriceMinor: Math.round(Number(opt.suggestedUnitPrice ?? 0) * 100),
          inStock: opt.available ?? 0,
        },
      ]);
    }
    setOpen(false);
    search.setSearch("");
  };

  const addWritten = () =>
    onChange([
      ...lines,
      {
        key: crypto.randomUUID(),
        variantId: null,
        name: "",
        sku: null,
        quantity: 1,
        unitPriceMinor: 0,
        inStock: null,
      },
    ]);

  return (
    <div className="flex flex-col gap-2">
      {lines.length > 0 && (
        <ul className="divide-y rounded-[10px] border">
          {lines.map((l) => (
            <li
              key={l.key}
              className="grid grid-cols-[minmax(0,1fr)_auto_auto_auto] items-center gap-x-3 gap-y-1 px-3 py-2.5"
            >
              <div className="min-w-0">
                {l.variantId ? (
                  <div className="line-clamp-2 text-sm font-medium">
                    {l.name}
                  </div>
                ) : (
                  <input
                    autoFocus={!l.name}
                    aria-label="What it is"
                    placeholder="What it is, e.g. Delivery to Ikoyi"
                    value={l.name}
                    disabled={disabled}
                    onChange={(e) => update(l.key, { name: e.target.value })}
                    className="w-full min-w-0 bg-transparent text-sm font-medium outline-none placeholder:font-normal placeholder:text-muted-foreground"
                  />
                )}
                <div className="text-xs text-muted-foreground">
                  {l.variantId ? (
                    <>
                      {l.sku && `${l.sku} · `}
                      {l.inStock === null ? null : l.inStock > 0 ? (
                        `${l.inStock} in stock`
                      ) : (
                        <span className="text-amber-700 dark:text-amber-400">
                          Out of stock
                        </span>
                      )}
                    </>
                  ) : (
                    "Not from the catalogue"
                  )}
                </div>
              </div>

              <div className="flex h-8 items-center rounded-md border">
                <button
                  type="button"
                  aria-label={`One fewer ${l.name || "item"}`}
                  disabled={disabled || l.quantity <= 1}
                  onClick={() => update(l.key, { quantity: l.quantity - 1 })}
                  className="inline-flex size-8 items-center justify-center text-muted-foreground disabled:opacity-40"
                >
                  <Minus className="size-3.5" />
                </button>
                <input
                  aria-label="Quantity"
                  inputMode="numeric"
                  value={l.quantity}
                  disabled={disabled}
                  onChange={(e) => {
                    const n = Number(e.target.value.replace(/\D/g, ""));
                    update(l.key, {
                      quantity: Math.max(1, Math.min(n || 1, 100000)),
                    });
                  }}
                  className="w-9 bg-transparent text-center text-sm tabular-nums outline-none"
                />
                <button
                  type="button"
                  aria-label={`One more ${l.name || "item"}`}
                  disabled={disabled}
                  onClick={() => update(l.key, { quantity: l.quantity + 1 })}
                  className="inline-flex size-8 items-center justify-center text-muted-foreground"
                >
                  <Plus className="size-3.5" />
                </button>
              </div>

              <PriceInput
                minor={l.unitPriceMinor}
                symbol={symbol(currency)}
                disabled={disabled}
                onChange={(minor) => update(l.key, { unitPriceMinor: minor })}
              />

              <button
                type="button"
                aria-label={`Remove ${l.name || "this line"}`}
                disabled={disabled}
                onClick={() => remove(l.key)}
                className="inline-flex size-7 items-center justify-center rounded-md text-muted-foreground hover:bg-muted"
              >
                <X className="size-3.5" />
              </button>
            </li>
          ))}
          <li className="flex justify-between px-3 py-2 text-sm">
            <span className="text-muted-foreground">Total</span>
            <span className="font-semibold tabular-nums">
              {wholeFromMinor(editorTotal(lines), currency)}
            </span>
          </li>
        </ul>
      )}

      {!disabled && (
        <div className="flex flex-wrap gap-2">
          <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
              <button
                type="button"
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-[14px] font-semibold transition-colors hover:bg-muted"
              >
                <Search className="size-3.5 text-muted-foreground" />
                Add a product
              </button>
            </PopoverTrigger>
            <PopoverContent
              className="w-[min(440px,90vw)] p-0"
              align="start"
              sideOffset={4}
            >
              <Command shouldFilter={false}>
                <CommandInput
                  placeholder="Search by name, SKU or barcode"
                  value={search.search}
                  onValueChange={search.setSearch}
                />
                <CommandEmpty className="py-6 text-center text-sm text-muted-foreground">
                  {search.isLoading ? "Searching…" : "Nothing matches that"}
                </CommandEmpty>
                <CommandGroup className="max-h-72 overflow-auto p-1">
                  {search.options.map((opt) => (
                    <CommandItem
                      key={opt.id}
                      value={opt.id}
                      onSelect={() => addVariant(opt)}
                      className="flex cursor-pointer items-center gap-2.5 px-2 py-2"
                    >
                      <Package className="size-4 shrink-0 text-muted-foreground" />
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm">
                          {variantName(opt.productName, opt.title)}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {opt.sku && `${opt.sku} · `}
                          {opt.available > 0
                            ? `${opt.available} in stock`
                            : "Out of stock"}
                        </div>
                      </div>
                      <span className="text-sm tabular-nums">
                        {wholeFromMinor(
                          Math.round(Number(opt.suggestedUnitPrice ?? 0) * 100),
                          currency,
                        )}
                      </span>
                    </CommandItem>
                  ))}
                </CommandGroup>
              </Command>
            </PopoverContent>
          </Popover>
          <button
            type="button"
            onClick={addWritten}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-[14px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <PenLine className="size-3.5" />
            Something not in the catalogue
          </button>
        </div>
      )}
    </div>
  );
}

/** A price typed in whole currency units, held as minor units. */
function PriceInput({
  minor,
  symbol,
  disabled,
  onChange,
}: {
  minor: number;
  symbol: string;
  disabled?: boolean;
  onChange: (minor: number) => void;
}) {
  const [text, setText] = useState<string | null>(null);
  const shown = text ?? (minor ? (minor / 100).toLocaleString("en-NG") : "");

  return (
    <label
      className={cn(
        "flex h-8 w-[118px] items-center gap-1 rounded-md border px-2 focus-within:border-primary",
        disabled && "opacity-60",
      )}
    >
      <span className="text-xs text-muted-foreground">{symbol}</span>
      <input
        aria-label="Price each"
        inputMode="decimal"
        placeholder="0"
        value={shown}
        disabled={disabled}
        onChange={(e) => setText(e.target.value.replace(/[^\d.,]/g, ""))}
        onBlur={() => {
          if (text === null) return;
          const n = Number(text.replace(/,/g, "") || 0);
          onChange(Number.isFinite(n) ? Math.round(n * 100) : minor);
          setText(null);
        }}
        className="w-full min-w-0 bg-transparent text-right text-sm tabular-nums outline-none"
      />
    </label>
  );
}
