"use client";

import { useEffect, useState } from "react";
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
import { useProductSearch } from "@/shared/hooks/use-product-search";
import { Search, Package, Minus, Plus } from "lucide-react";
import { cn } from "@/lib/utils";

export type PickedProduct = {
  productId: string;
  quantity: number;
  productName: string;
  slug: string;
  imageUrl: string | null;
};

type SelectedMeta = {
  quantity: number;
  productName: string;
  slug: string;
  imageUrl: string | null;
  stock: number;
};

type Props = {
  storeId: string | null;
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  submitLabel?: string;
  error?: string | null;
  /** Products already added — excluded from the results so they can't be picked twice */
  excludeIds?: string[];
  onSubmit: (items: PickedProduct[]) => void;
};

export function ProductPickerSheet({
  storeId,
  open,
  onClose,
  title,
  description,
  submitLabel = "Add products",
  error: externalError,
  excludeIds = [],
  onSubmit,
}: Props) {
  const [selected, setSelected] = useState<Record<string, SelectedMeta>>({});
  const [internalError, setInternalError] = useState<string | null>(null);

  const { options, isLoading, search, setSearch } = useProductSearch(storeId);
  const excludeSet = new Set(excludeIds);
  const visibleOptions = options.filter((p) => !excludeSet.has(p.id));

  const selectedIds = Object.keys(selected);
  const totalQty = Object.values(selected).reduce((s, v) => s + v.quantity, 0);
  const displayError = externalError ?? internalError;

  const toggle = (p: (typeof options)[0]) => {
    setInternalError(null);
    setSelected((prev) => {
      if (prev[p.id]) {
        const next = { ...prev };
        delete next[p.id];
        return next;
      }
      return {
        ...prev,
        [p.id]: {
          quantity: 1,
          productName: p.name,
          slug: p.slug,
          imageUrl: p.imageUrl,
          stock: p.stock,
        },
      };
    });
  };

  const setQty = (productId: string, qty: number) => {
    if (qty <= 0) {
      setSelected((prev) => {
        const next = { ...prev };
        delete next[productId];
        return next;
      });
      return;
    }
    setSelected((prev) => ({
      ...prev,
      [productId]: { ...prev[productId], quantity: qty },
    }));
  };

  const reset = () => {
    setSelected({});
    setSearch("");
    setInternalError(null);
  };

  useEffect(() => {
    if (!open) reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const handleOpenChange = (next: boolean) => {
    if (!next) {
      reset();
      onClose();
    }
  };

  const handleSubmit = () => {
    if (selectedIds.length === 0) {
      setInternalError("Select at least one product");
      return;
    }
    setInternalError(null);
    onSubmit(
      selectedIds.map((productId) => ({
        productId,
        quantity: selected[productId].quantity,
        productName: selected[productId].productName,
        slug: selected[productId].slug,
        imageUrl: selected[productId].imageUrl,
      })),
    );
  };

  return (
    <Sheet open={open} onOpenChange={handleOpenChange}>
      <SheetContent className="flex flex-col h-full p-0 gap-0 w-full sm:max-w-[550px] bg-white">
        <SheetHeader className="px-4 pt-6 pb-4 border-b shrink-0">
          <SheetTitle>{title}</SheetTitle>
          {description && <SheetDescription>{description}</SheetDescription>}
        </SheetHeader>

        <div className="px-4 py-3 border-b shrink-0">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search by product name…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 h-10 rounded-md border border-input bg-muted text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
            />
          </div>
        </div>

        <ScrollArea className="flex-1 min-h-0">
          <div className="p-4 space-y-2">
            {isLoading ? (
              <p className="py-10 text-center text-sm text-muted-foreground">
                Searching…
              </p>
            ) : visibleOptions.length === 0 ? (
              <div className="flex flex-col items-center gap-2 py-14">
                <Package className="h-8 w-8 text-muted-foreground/30" />
                <p className="text-sm text-muted-foreground">
                  {search ? "No products found" : "Search to find products"}
                </p>
              </div>
            ) : (
              visibleOptions.map((p) => {
                const isSelected = !!selected[p.id];
                const qty = selected[p.id]?.quantity ?? 0;
                const outOfStock = p.stock === 0;

                return (
                  <div
                    key={p.id}
                    className={cn(
                      "flex items-center gap-3 rounded-lg border p-3 transition-colors",
                      isSelected
                        ? "border-primary bg-primary/5"
                        : "border-border bg-muted/30",
                    )}
                  >
                    <button
                      type="button"
                      onClick={() => toggle(p)}
                      className="h-11 w-11 shrink-0 overflow-hidden rounded-md border bg-background flex items-center justify-center"
                    >
                      {p.imageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={p.imageUrl}
                          alt={p.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <Package className="h-5 w-5 text-muted-foreground/30" />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => toggle(p)}
                      className="flex-1 min-w-0 text-left"
                    >
                      <p className="text-sm font-medium leading-tight truncate">
                        {p.name}
                      </p>
                      <p className="mt-0.5 text-xs text-muted-foreground truncate">
                        {p.slug}
                      </p>
                      <p
                        className={cn(
                          "mt-0.5 text-xs",
                          outOfStock ? "text-destructive" : "text-muted-foreground",
                        )}
                      >
                        {outOfStock ? "Out of stock" : `${p.stock} in stock`}
                      </p>
                    </button>

                    {isSelected ? (
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => setQty(p.id, qty - 1)}
                          className="h-7 w-7 rounded-md border flex items-center justify-center hover:bg-muted transition-colors"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="w-8 text-center text-sm font-medium tabular-nums">
                          {qty}
                        </span>
                        <button
                          type="button"
                          onClick={() => setQty(p.id, qty + 1)}
                          className="h-7 w-7 rounded-md border flex items-center justify-center hover:bg-muted transition-colors"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => toggle(p)}
                        className="h-5 w-5 shrink-0 rounded-full border-2 border-border"
                      />
                    )}
                  </div>
                );
              })
            )}
          </div>
        </ScrollArea>

        <SheetFooter className="px-4 py-4 border-t shrink-0 flex-row items-center gap-2">
          {displayError ? (
            <p className="flex-1 text-xs text-destructive">{displayError}</p>
          ) : selectedIds.length > 0 ? (
            <p className="flex-1 text-xs text-muted-foreground">
              {selectedIds.length} product{selectedIds.length !== 1 ? "s" : ""} ·{" "}
              {totalQty} unit{totalQty !== 1 ? "s" : ""}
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
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={handleSubmit}
              disabled={selectedIds.length === 0}
            >
              {selectedIds.length > 0
                ? `${submitLabel} (${selectedIds.length})`
                : submitLabel}
            </Button>
          </div>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
