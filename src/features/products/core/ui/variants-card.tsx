/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useMemo, useState } from "react";
import { Button } from "@/shared/ui/button";
import { ProductVariant } from "../api/product-variants.api";
import { useProductVariants } from "../hooks/use-product-variants";
import { useProductOptions } from "../hooks/use-product-options";
import { VariantEditDialog } from "./variant-edit-dialog";
import { BulkAssignImageDialog } from "./bulk-assign-image-dialog";
import { DeleteIconDialog } from "@/shared/ui/delete-dialog-icon";
import {
  useGenerateBarcodeForVariant,
  useBulkGenerateForProduct,
  useGenerateLabelsPdf,
} from "../../barcodes/hooks/use-barcodes";
import { Barcode, Printer, Loader2, ImagePlus } from "lucide-react";
import Image from "next/image";
import { toast } from "sonner";
import { useFormatMoney } from "@/shared/utils/format-money";
import { InlineEditCell } from "./inline-edit-cell";
import { cn } from "@/lib/utils";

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

  if (
    !Number.isFinite(p) ||
    !Number.isFinite(c) ||
    !p ||
    !String(cost ?? "").trim()
  ) {
    return <span className="px-2 text-sm text-muted-foreground">—</span>;
  }

  const percent = ((p - c) / p) * 100;
  return (
    <span
      className={cn(
        "px-2 text-sm font-medium tabular-nums",
        percent < 0 && "text-destructive",
      )}
    >
      {percent.toFixed(1)}%
    </span>
  );
}

export function VariantsCard({ productId }: { productId: string }) {
  const { variants, isLoading, updateVariant } = useProductVariants(productId);
  const { symbol } = useFormatMoney();

  /** One field, saved in place. Errors toast and the cell puts the old
   *  value back — the merchant should not have to guess whether a number
   *  they typed actually landed. */
  const saveField = async (
    v: ProductVariant,
    field: "regularPrice" | "costPrice" | "stockQuantity",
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
                    <th className="p-2 font-medium">Price</th>
                    <th className="p-2 font-medium">
                      Cost
                      <span className="ml-1 font-normal text-muted-foreground">
                        (private)
                      </span>
                    </th>
                    <th className="p-2 font-medium">Margin</th>
                    <th className="p-2 font-medium">Stock</th>
                    <th className="p-2 font-medium">Barcode</th>
                    <th className="p-2 pr-4 text-right font-medium">Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {group.variants.map((v) => {
                    const anyV = v as any;
                    const hasBarcode = !!anyV.barcode?.trim();
                    const barcodeImageUrl = anyV.barcodeImageUrl ?? null;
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
                            value={anyV.salePrice ?? anyV.regularPrice}
                            prefix={symbol()}
                            onSave={(next) =>
                              saveField(v, "regularPrice", next ?? "0")
                            }
                          />
                        </td>

                        <td className="p-2">
                          <InlineEditCell
                            ariaLabel={`Cost for ${variantLabel(v)}`}
                            value={anyV.costPrice}
                            prefix={symbol()}
                            onSave={(next) => saveField(v, "costPrice", next)}
                          />
                        </td>

                        <td className="p-2">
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
                          {barcodeImageUrl ? (
                            <div className="flex items-center gap-2">
                              <Image
                                src={barcodeImageUrl}
                                alt={anyV.barcode ?? "barcode"}
                                width={80}
                                height={32}
                                className="object-contain"
                              />
                              <span className="text-xs text-muted-foreground font-mono">
                                {anyV.barcode}
                              </span>
                            </div>
                          ) : hasBarcode ? (
                            <span className="text-xs text-muted-foreground font-mono">
                              {anyV.barcode}
                            </span>
                          ) : (
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              className="h-7 px-2 text-xs text-muted-foreground"
                              onClick={() => handleGenerateOne(v.id)}
                              disabled={isGenerating}
                            >
                              {isGenerating ? (
                                <Loader2 className="h-3 w-3 animate-spin mr-1" />
                              ) : (
                                <Barcode className="h-3 w-3 mr-1" />
                              )}
                              Generate
                            </Button>
                          )}
                        </td>

                        <td className="p-2 pr-4">
                          <div className="flex items-center justify-end gap-3">
                            <Button
                              variant="link"
                              size="sm"
                              onClick={() => setEditing(v)}
                              className="px-2"
                            >
                              Edit
                            </Button>

                            <DeleteIconDialog
                              endpoint={`/api/catalog/variants/${v.id}`}
                              title="Delete variant"
                              description="Are you sure you want to delete this variant? This action cannot be undone."
                              refetchKey="product-variants"
                            />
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
