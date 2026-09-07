/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useMemo, useState } from "react";
import { Button } from "@/shared/ui/button";
import { ProductVariant } from "../api/product-variants.api";
import { useProductVariants } from "../hooks/use-product-variants";
import { useProductOptions } from "../hooks/use-product-options";
import { VariantEditDialog } from "./variant-edit-dialog";
import { BulkAssignImageDialog } from "./bulk-assign-image-dialog";
import {
  useGenerateBarcodeForVariant,
  useBulkGenerateForProduct,
  useGenerateLabelsPdf,
} from "../../barcodes/hooks/use-barcodes";
import {
  Barcode,
  ImagePlus,
  Loader2,
  Info,
  MoreVertical,
  Pencil,
  Printer,
  Trash2,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import { toast } from "sonner";
import { useFormatMoney } from "@/shared/utils/format-money";
import { InlineEditCell } from "./inline-edit-cell";
import { cn } from "@/lib/utils";
import { Badge } from "@/shared/ui/badge";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/shared/ui/tooltip";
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

function variantLabel(v: ProductVariant) {
  const parts = [v.option1, v.option2, v.option3].filter(Boolean);
  if (parts.length) return parts.join(" - ");
  return v.title ?? "Default variant";
}

const norm = (s?: string | null) => (s ?? "").trim().toLowerCase();

/** Margin for one row. Mirrors PricingFields on the forms, so the number
 *  a merchant sees while typing a cost is the number they see in the
 *  table afterwards. Blank when there is no cost — most of a catalogue
 *  has none, and a column of dashes reads as broken. */
function MarginCell({
  price,
  cost,
}: {
  price: string | null | undefined;
  cost: string | null | undefined;
}) {
  const p = Number(String(price ?? "").trim());
  const c = Number(String(cost ?? "").trim());

  // Nothing at all without a cost. This is a second line under the cost
  // field, not a column of its own, so an empty cost simply has no
  // margin to report — a dash would read as missing data.
  if (
    !Number.isFinite(p) ||
    !Number.isFinite(c) ||
    !p ||
    !String(cost ?? "").trim()
  ) {
    return null;
  }

  const percent = ((p - c) / p) * 100;
  return (
    <div
      className={cn(
        "px-2 text-xs tabular-nums",
        percent < 0 ? "text-destructive" : "text-muted-foreground",
      )}
    >
      {percent < 0 ? "Loss " : "Margin "}
      {percent.toFixed(1)}%
    </div>
  );
}

/** A column heading with an info tooltip, for the ones whose meaning is
 *  not obvious from the word alone. */
function HeaderHint({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span className="inline-flex cursor-help items-center gap-1">
          {label}
          <Info className="size-3.5 text-muted-foreground" aria-hidden />
        </span>
      </TooltipTrigger>
      <TooltipContent side="top" className="max-w-64">
        {children}
      </TooltipContent>
    </Tooltip>
  );
}

/** Stock health at a glance, so a merchant scanning the table sees which
 *  rows need attention without comparing two numbers per row. */
function StatusCell({
  stock,
  lowAt,
  isActive,
}: {
  stock: string | null | undefined;
  lowAt: string | null | undefined;
  isActive?: boolean;
}) {
  if (isActive === false) {
    return <Badge variant="secondary">Inactive</Badge>;
  }

  const qty = Number(String(stock ?? "").trim());
  const threshold = Number(String(lowAt ?? "").trim());

  if (!Number.isFinite(qty)) return null;
  if (qty <= 0) return <Badge variant="destructive">Out of stock</Badge>;
  if (Number.isFinite(threshold) && threshold > 0 && qty <= threshold) {
    return <Badge variant="outline">Low</Badge>;
  }
  return <Badge variant="secondary">In stock</Badge>;
}

export function VariantsCard({ productId }: { productId: string }) {
  const { variants, isLoading, updateVariant, deleteVariant } =
    useProductVariants(productId);
  const { symbol } = useFormatMoney();

  /** One field, saved in place. Errors toast and the cell puts the old
   *  value back — the merchant should not have to guess whether a number
   *  they typed actually landed. */
  const saveField = async (
    v: ProductVariant,
    field:
      | "regularPrice"
      | "salePrice"
      | "costPrice"
      | "stockQuantity"
      | "lowStockThreshold",
    next: string | null,
  ) => {
    try {
      await updateVariant.mutateAsync({
        variantId: v.id,
        payload: { [field]: next } as Partial<ProductVariant>,
      });
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { error?: { message?: string } } } })
          ?.response?.data?.error?.message ?? "Could not save";
      toast.error(message);
      throw err;
    }
  };
  const { options } = useProductOptions(productId);
  const [editing, setEditing] = useState<ProductVariant | null>(null);
  const [bulkAssignFor, setBulkAssignFor] = useState<string | null>(null);
  // Held outside the menu: opening a dialog from inside one races the
  // menu's own unmount.
  const [deleting, setDeleting] = useState<ProductVariant | null>(null);

  const generateOne = useGenerateBarcodeForVariant();
  const generateAll = useBulkGenerateForProduct();
  const generatePdf = useGenerateLabelsPdf();

  // Group by whichever option is literally named "Size" (independent of
  // its position) — Size always takes precedence as the grouping axis,
  // e.g. "Bath" / "Face" / "Hand" as headers, each listing every colour
  // underneath. Falls back to whichever option is in the last slot the
  // variants vary by, for products with no option named Size.
  const sortedOptions = useMemo(
    () => [...options].sort((a, b) => a.position - b.position),
    [options],
  );

  const sizeOption = useMemo(
    () => sortedOptions.find((o) => norm(o.name).includes("size")),
    [sortedOptions],
  );

  const fallbackGroupIndex = Math.min(sortedOptions.length, 3) - 1;

  const groupOptionIndex = sizeOption
    ? sortedOptions.findIndex((o) => o.id === sizeOption.id)
    : fallbackGroupIndex;

  const groupOptionName = sizeOption
    ? sizeOption.name
    : (sortedOptions[fallbackGroupIndex]?.name ?? "Group");

  // Bulk-assign works on whichever option is actually named Color/Colour
  // (independent of which position it's in) — that's the axis a shared
  // photo makes sense for, unlike Size/Material/etc.
  const colorOption = useMemo(
    () => sortedOptions.find((o) => norm(o.name).includes("colo")),
    [sortedOptions],
  );

  const getGroupValue = (v: ProductVariant) => {
    if (groupOptionIndex === 0) return v.option1 ?? "";
    if (groupOptionIndex === 1) return v.option2 ?? "";
    if (groupOptionIndex === 2) return v.option3 ?? "";
    return "";
  };

  const getRowSortValue = (v: ProductVariant) => {
    const parts = [v.option1, v.option2, v.option3];
    parts.splice(groupOptionIndex, 1);
    return parts.filter(Boolean).join(" - ");
  };

  const groupedBySize = useMemo(() => {
    const map = new Map<string, ProductVariant[]>();
    for (const v of variants) {
      const size = (getGroupValue(v) || "").trim();
      const list = map.get(size) ?? [];
      list.push(v);
      map.set(size, list);
    }
    return Array.from(map.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([size, list]) => ({
        size,
        variants: list.sort((x, y) =>
          getRowSortValue(x).localeCompare(getRowSortValue(y)),
        ),
      }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [variants, groupOptionIndex]);

  const colorOptionIndex = colorOption
    ? sortedOptions.findIndex((o) => o.id === colorOption.id)
    : -1;

  // Distinct color values across all variants, for the "assign a photo
  // to every [Color]" action — independent of the grouping above.
  const colorValues = useMemo(() => {
    if (colorOptionIndex === -1) return [];
    const seen = new Set<string>();
    for (const v of variants) {
      const value =
        colorOptionIndex === 0
          ? v.option1
          : colorOptionIndex === 1
            ? v.option2
            : v.option3;
      if (value?.trim()) seen.add(value.trim());
    }
    return Array.from(seen).sort((a, b) => a.localeCompare(b));
  }, [colorOptionIndex, variants]);

  const handleGenerateAll = async () => {
    try {
      const result = await generateAll.mutateAsync({ productId });
      toast.success(
        `Generated ${result.succeeded} barcode${result.succeeded !== 1 ? "s" : ""}${result.failed > 0 ? `, ${result.failed} failed` : ""}`,
      );
    } catch (e: any) {
      toast.error(e?.message ?? "Failed to generate barcodes");
    }
  };

  const handleGenerateOne = async (variantId: string) => {
    try {
      await generateOne.mutateAsync({ variantId });
      toast.success("Barcode generated");
    } catch (e: any) {
      toast.error(e?.message ?? "Failed to generate barcode");
    }
  };

  const handlePrintLabels = async () => {
    const variantIds = variants.map((v) => v.id);
    try {
      const result = await generatePdf.mutateAsync({ variantIds });
      window.open(result.pdfUrl, "_blank");
    } catch (e: any) {
      toast.error(e?.message ?? "Failed to generate labels PDF");
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between">
        <div>
          <h2 className="font-medium">Variants</h2>
          <p className="text-sm text-muted-foreground">
            Edit SKU, pricing, and activation per variant.
          </p>
        </div>

        {variants.length > 0 && (
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handlePrintLabels}
              disabled={generatePdf.isPending}
            >
              {generatePdf.isPending ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Printer className="h-3.5 w-3.5" />
              )}
              Print Labels
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleGenerateAll}
              disabled={generateAll.isPending}
            >
              {generateAll.isPending ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Barcode className="h-3.5 w-3.5" />
              )}
              Generate All Barcodes
            </Button>

            {colorValues.length > 0 && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setBulkAssignFor(colorValues[0])}
              >
                <ImagePlus className="h-3.5 w-3.5" />
                Assign Photo to Colour
              </Button>
            )}
          </div>
        )}
      </div>

      {isLoading ? (
        <div className="text-sm text-muted-foreground">Loading...</div>
      ) : variants.length === 0 ? (
        <div className="text-sm text-muted-foreground">
          No variants yet. Add option values then click &quot;Generate
          variants&quot;.
        </div>
      ) : (
        <div className="space-y-4">
          {groupedBySize.map((group) => (
            <div key={group.size} className="overflow-auto rounded-md border">
              <div className="px-3 py-2 text-sm font-medium bg-muted/40">
                {groupOptionName}: {group.size}
              </div>

              <table className="w-full text-sm">
                {/* Price, cost and stock are columns now, edited in place.
                    They were the reason every change meant opening a
                    dialog — eight variants was eight round trips. */}
                <thead className="bg-muted/20">
                  <tr className="text-left">
                    <th className="p-2 font-medium">Variant</th>
                    <th className="p-2 font-medium">Regular Price</th>
                    <th className="p-2 font-medium">Sales Price</th>
                    <th className="p-2 font-medium">
                      <HeaderHint label="Cost Price">
                        What you pay for this variant. Never shown to customers
                        — it is what makes margin and profit reportable.
                      </HeaderHint>
                    </th>
                    <th className="p-2 font-medium">Stock</th>
                    <th className="p-2 font-medium">
                      <HeaderHint label="L.S.T">
                        Low Stock Threshold — the level at which this variant
                        starts showing as Low, so you know to reorder before it
                        runs out.
                      </HeaderHint>
                    </th>
                    <th className="p-2 font-medium">Status</th>
                    <th className="p-2 pr-4 text-right font-medium sr-only">
                      Actions
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {group.variants.map((v) => {
                    const anyV = v as any;
                    const hasBarcode = !!anyV.barcode?.trim();
                    const isGenerating =
                      generateOne.isPending &&
                      generateOne.variables?.variantId === v.id;

                    return (
                      <tr key={v.id} className="border-t">
                        <td className="p-2">
                          <div className="font-medium">{variantLabel(v)}</div>
                          {v.sku && (
                            <div className="text-xs text-muted-foreground">
                              SKU: {v.sku}
                            </div>
                          )}
                        </td>

                        <td className="p-2">
                          <InlineEditCell
                            ariaLabel={`Price for ${variantLabel(v)}`}
                            value={anyV.regularPrice}
                            prefix={symbol()}
                            onSave={(next) =>
                              saveField(v, "regularPrice", next ?? "0")
                            }
                          />
                        </td>

                        <td className="p-2">
                          <InlineEditCell
                            ariaLabel={`Sale price for ${variantLabel(v)}`}
                            value={anyV.salePrice}
                            prefix={symbol()}
                            onSave={(next) => saveField(v, "salePrice", next)}
                          />
                        </td>

                        <td className="p-2">
                          <InlineEditCell
                            ariaLabel={`Cost for ${variantLabel(v)}`}
                            value={anyV.costPrice}
                            prefix={symbol()}
                            onSave={(next) => saveField(v, "costPrice", next)}
                          />
                          {/* Margin sits under the cost that produces it,
                              the way SKU sits under the variant name —
                              it is a consequence of that cell, not a
                              column a merchant scans on its own. */}
                          <MarginCell
                            price={anyV.salePrice ?? anyV.regularPrice}
                            cost={anyV.costPrice}
                          />
                        </td>

                        <td className="p-2">
                          <InlineEditCell
                            ariaLabel={`Stock for ${variantLabel(v)}`}
                            value={anyV.stockQuantity}
                            onSave={(next) =>
                              saveField(v, "stockQuantity", next)
                            }
                          />
                        </td>

                        <td className="p-2">
                          <InlineEditCell
                            ariaLabel={`Low stock alert for ${variantLabel(v)}`}
                            value={anyV.lowStockThreshold}
                            onSave={(next) =>
                              saveField(v, "lowStockThreshold", next)
                            }
                          />
                        </td>

                        <td className="p-2">
                          <StatusCell
                            stock={anyV.stockQuantity}
                            lowAt={anyV.lowStockThreshold}
                            isActive={v.isActive}
                          />
                        </td>

                        <td className="p-2 pr-4">
                          {/* A menu, not two visible controls: price, cost
                              and stock are edited in the row now, so what
                              is left here is occasional and does not need
                              to take column width from them. */}
                          <div className="flex items-center justify-end">
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  aria-label={`Actions for ${variantLabel(v)}`}
                                  className="size-8 text-muted-foreground hover:text-foreground"
                                >
                                  <MoreVertical className="size-4" />
                                </Button>
                              </DropdownMenuTrigger>

                              <DropdownMenuContent align="end" className="w-52">
                                <DropdownMenuItem
                                  onSelect={() => setEditing(v)}
                                >
                                  <Pencil className="size-4" />
                                  Edit details
                                </DropdownMenuItem>

                                {!hasBarcode ? (
                                  <DropdownMenuItem
                                    disabled={isGenerating}
                                    onSelect={() => handleGenerateOne(v.id)}
                                  >
                                    <Barcode className="size-4" />
                                    {isGenerating
                                      ? "Generating…"
                                      : "Generate barcode"}
                                  </DropdownMenuItem>
                                ) : null}

                                <DropdownMenuSeparator />

                                <DropdownMenuItem
                                  variant="destructive"
                                  onSelect={() => setDeleting(v)}
                                >
                                  <Trash2 className="size-4" />
                                  Delete variant
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ))}
        </div>
      )}

      <AlertDialog
        open={!!deleting}
        onOpenChange={(open) => !open && setDeleting(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Delete {deleting ? variantLabel(deleting) : "variant"}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              This removes the variant and its inventory. It cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteVariant.isPending}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={deleteVariant.isPending}
              className="bg-destructive text-white hover:bg-destructive/90"
              onClick={async () => {
                if (!deleting) return;
                try {
                  await deleteVariant.mutateAsync(deleting.id);
                  toast.success("Variant deleted");
                  setDeleting(null);
                } catch {
                  toast.error("Could not delete variant");
                }
              }}
            >
              {deleteVariant.isPending ? "Deleting…" : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <VariantEditDialog
        open={!!editing}
        variant={editing}
        productId={productId}
        onClose={() => setEditing(null)}
      />

      <BulkAssignImageDialog
        open={!!bulkAssignFor}
        productId={productId}
        variants={variants}
        colorOptionIndex={colorOptionIndex}
        colorValues={colorValues}
        initialColorValue={bulkAssignFor}
        onClose={() => setBulkAssignFor(null)}
      />
    </div>
  );
}
