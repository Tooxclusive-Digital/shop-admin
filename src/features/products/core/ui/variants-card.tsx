/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useMemo, useState } from "react";
import { Button } from "@/shared/ui/button";
import { opensRow } from "@/shared/lib/row-click";
import { ProductVariant } from "../api/product-variants.api";
import { useProductVariants } from "../hooks/use-product-variants";
import { useProductOptions } from "../hooks/use-product-options";
import { VariantEditDialog } from "./variant-edit-dialog";
import { VariantPhotoDialog } from "./variant-photo-dialog";
import { AssignPhotoToColourButton } from "./variant-toolbar";
import { useGenerateBarcodeForVariant } from "../../barcodes/hooks/use-barcodes";
import {
  Barcode,
  ImagePlus,
  Info,
  MoreVertical,
  Pencil,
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
import Image from "next/image";
import { cn } from "@/lib/utils";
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

/**
 * The variant's name, with the grouping option first.
 *
 * The raw option slots are in whatever order the merchant defined them,
 * so a product with Colour in option1 and Size in option2 read
 * "Anthracite - Grand King" while sitting under a "Size: Grand King"
 * heading — the group's own value trailing behind the thing that varies
 * within it. Leading with it matches the heading and puts the part that
 * actually differs between rows where the eye scans.
 *
 * groupIndex is the slot the table groups by (see groupOptionIndex);
 * -1 or an out-of-range value falls back to plain slot order.
 */
function variantLabel(v: ProductVariant, groupIndex = -1) {
  const slots = [v.option1, v.option2, v.option3];
  const lead = groupIndex >= 0 ? slots[groupIndex] : null;

  const parts = lead
    ? [lead, ...slots.filter((_, i) => i !== groupIndex)].filter(Boolean)
    : slots.filter(Boolean);

  if (parts.length) return parts.join(" / ");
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
  price: string | number | null | undefined;
  cost: string | number | null | undefined;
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

/** Cuts a long value with an ellipsis, so one row cannot widen a column
 *  for every other row. */
function truncate(value: string, max: number) {
  return value.length > max ? `${value.slice(0, max)}…` : value;
}

export function VariantsCard({
  productId,
  isSimple,
}: {
  productId: string;
  /** Simple products have no options builder, so the empty state must not
   *  send the merchant looking for one. */
  isSimple?: boolean;
}) {
  const { variants, isLoading, updateVariant, deleteVariant } =
    useProductVariants(productId);
  const { symbol, money } = useFormatMoney();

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
      | "lowStockThreshold"
      | "weight",
    next: string | null,
  ) => {
    try {
      await updateVariant.mutateAsync({
        variantId: v.id,
        // Sent as the string the cell holds; the backend's DTO coerces
        // it with @Type(() => Number). The cast is because ProductVariant
        // types these as numbers on the way back, not on the way in.
        payload: { [field]: next } as unknown as Partial<ProductVariant>,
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
  // Held outside the menu: opening a dialog from inside one races the
  // menu's own unmount.
  const [deleting, setDeleting] = useState<ProductVariant | null>(null);
  const [pickingPhotoFor, setPickingPhotoFor] = useState<ProductVariant | null>(
    null,
  );

  const generateOne = useGenerateBarcodeForVariant();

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

  // The merchant's own ordering, taken from each option value's position.
  //
  // Sorting the strings instead put "10" before "6" — character by
  // character, "1" < "6" — and would have alphabetised S/M/L/XL into
  // L/M/S/XL, destroying an order the merchant set deliberately.
  //
  // Anything with no recorded position sorts last, then alphabetically
  // with numeric collation so "6" still precedes "10".
  const valueRank = useMemo(() => {
    const rank = new Map<string, number>();
    for (const opt of sortedOptions) {
      for (const val of opt.values ?? []) {
        rank.set(`${opt.name}::${norm(val.value)}`, val.position ?? 0);
      }
    }
    return rank;
  }, [sortedOptions]);

  const rankOf = (optionName: string | undefined, value: string) => {
    if (!optionName) return Number.MAX_SAFE_INTEGER;
    return (
      valueRank.get(`${optionName}::${norm(value)}`) ?? Number.MAX_SAFE_INTEGER
    );
  };

  // One table, ordered by the grouping option then by what varies within
  // it. Separate tables per size repeated the header for every group and
  // made the columns line up only within a group, not down the page —
  // which is the whole point of a grid you scan.
  const sortedVariants = useMemo(() => {
    const slotName = (i: number) => sortedOptions[i]?.name;
    const otherIndex = sortedOptions.findIndex(
      (_, i) => i !== groupOptionIndex,
    );

    const compare = (a: string, b: string) =>
      a.localeCompare(b, undefined, { numeric: true });

    return [...variants].sort((x, y) => {
      const gx = getGroupValue(x) || "";
      const gy = getGroupValue(y) || "";
      const byRank =
        rankOf(slotName(groupOptionIndex), gx) -
        rankOf(slotName(groupOptionIndex), gy);
      if (byRank !== 0) return byRank;
      if (gx !== gy) return compare(gx, gy);

      const rx = getRowSortValue(x);
      const ry = getRowSortValue(y);
      const byRowRank =
        rankOf(slotName(otherIndex), rx) - rankOf(slotName(otherIndex), ry);
      if (byRowRank !== 0) return byRowRank;
      return compare(rx, ry);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [variants, groupOptionIndex, sortedOptions, valueRank]);

  const handleGenerateOne = async (variantId: string) => {
    try {
      await generateOne.mutateAsync({ variantId });
      toast.success("Barcode generated");
    } catch (e: any) {
      toast.error(e?.message ?? "Failed to generate barcode");
    }
  };

  return (
    <div className="space-y-4">
      {isLoading ? (
        <div className="text-sm text-muted-foreground">Loading...</div>
      ) : variants.length === 0 ? (
        <div className="text-sm text-muted-foreground">
          {isSimple ? (
            <>
              This product has no variant record yet. Save it from the Edit
              Product tab and its price and stock will appear here.
            </>
          ) : (
            <>
              No variants yet. Add option values then click &quot;Generate
              variants&quot;.
            </>
          )}
        </div>
      ) : (
        <>
          {/* Directly above the table, because both act on what the
              table shows: one sets the photo a colour's variants point
              at, the other the gallery the storefront shows for it.
              Renders nothing when the product has no colour option. */}
          <AssignPhotoToColourButton productId={productId} />

          <div
            className="overflow-auto rounded-md border"
            data-tour="product-variants-table"
          >
            <table className="w-full text-sm">
              {/* Price, cost and stock are columns now, edited in place.
                    They were the reason every change meant opening a
                    dialog — eight variants was eight round trips. */}
              <thead className="bg-muted/20">
                <tr className="text-left">
                  <th className="w-14 p-2 font-medium">
                    <span className="sr-only">Photo</span>
                  </th>
                  {/* "Variant" implies there are others to pick between.
                    A simple product has exactly one row, so the column
                    names what it holds instead. */}
                  <th className="p-2 font-medium">
                    {isSimple ? "Product" : "Variant"}
                  </th>
                  <th className="p-2 font-medium">Regular Price</th>
                  <th className="p-2 font-medium">Sales Price</th>
                  <th className="p-2 font-medium">
                    <HeaderHint label="Cost Price">
                      What you pay for this variant. Never shown to customers —
                      it is what makes margin and profit reportable.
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
                  <th className="p-2 font-medium">
                    <HeaderHint label="Weight">
                      In kilograms. Delivery options priced by weight add up
                      the cart&apos;s weight, and a variant with none counts
                      as 0 kg — the lightest band.
                    </HeaderHint>
                  </th>
                  <th className="p-2 pr-4 text-right font-medium sr-only">
                    Actions
                  </th>
                </tr>
              </thead>

              <tbody>
                {sortedVariants.map((v) => {
                  const anyV = v as any;
                  const hasBarcode = !!anyV.barcode?.trim();
                  const isGenerating =
                    generateOne.isPending &&
                    generateOne.variables?.variantId === v.id;

                  return (
                    <tr key={v.id} className="border-t">
                      <td className="p-2">
                        {/* Opens the photo picker, not the full editor: a
                          pick saves on click, so it needs no form around
                          it. */}
                        <button
                          type="button"
                          onClick={() => setPickingPhotoFor(v)}
                          aria-label={`Photo for ${variantLabel(v, groupOptionIndex)}`}
                          className="group relative block size-10 overflow-hidden rounded-md border bg-muted/40 transition-colors hover:border-foreground/30"
                        >
                          {v.image?.url ? (
                            <Image
                              src={v.image.url}
                              alt={v.image.altText ?? ""}
                              fill
                              sizes="40px"
                              className="object-cover"
                            />
                          ) : (
                            <span className="flex size-full items-center justify-center">
                              <ImagePlus className="size-4 text-muted-foreground transition-colors group-hover:text-foreground" />
                            </span>
                          )}
                        </button>
                      </td>

                      {/* The name opens the variant's details. Not the
                          whole row: its prices and stock are edited in
                          place, and a click beside one saves it. */}
                      <td
                        className="cursor-pointer p-2"
                        onClick={(e) => opensRow(e) && setEditing(v)}
                      >
                        <div className="font-medium">
                          {variantLabel(v, groupOptionIndex)}
                        </div>
                        {/* Under the name rather than a column: it is
                              read, not edited here, and its width went to
                              Weight. Truncated because generated SKUs run
                              past 40 chars; full value on hover. */}
                        {v.sku ? (
                          <div
                            title={v.sku}
                            className="max-w-56 truncate font-mono text-xs text-muted-foreground"
                          >
                            {truncate(v.sku, 32)}
                          </div>
                        ) : null}
                      </td>

                      <td className="p-2">
                        <InlineEditCell
                          ariaLabel={`Price for ${variantLabel(v, groupOptionIndex)}`}
                          value={v.regularPrice}
                          prefix={symbol()}
                          format={(x) => money(x)}
                          onSave={(next) =>
                            saveField(v, "regularPrice", next ?? "0")
                          }
                        />
                      </td>

                      <td className="p-2">
                        <InlineEditCell
                          ariaLabel={`Sale price for ${variantLabel(v, groupOptionIndex)}`}
                          value={v.salePrice}
                          prefix={symbol()}
                          format={(x) => money(x)}
                          onSave={(next) => saveField(v, "salePrice", next)}
                        />
                      </td>

                      <td className="p-2">
                        <InlineEditCell
                          ariaLabel={`Cost for ${variantLabel(v, groupOptionIndex)}`}
                          value={v.costPrice}
                          prefix={symbol()}
                          format={(x) => money(x)}
                          onSave={(next) => saveField(v, "costPrice", next)}
                        />
                        {/* Margin sits under the cost that produces it,
                              the way SKU sits under the variant name —
                              it is a consequence of that cell, not a
                              column a merchant scans on its own. */}
                        <MarginCell
                          price={v.salePrice ?? v.regularPrice}
                          cost={v.costPrice}
                        />
                      </td>

                      <td className="p-2">
                        <InlineEditCell
                          ariaLabel={`Stock for ${variantLabel(v, groupOptionIndex)}`}
                          value={v.inventory?.stockQuantity ?? null}
                          // Narrower than the money cells: a count is a
                          // few digits, and the width keeps Weight on
                          // screen at laptop sizes.
                          className="w-20"
                          onSave={(next) => saveField(v, "stockQuantity", next)}
                        />
                      </td>

                      <td className="p-2">
                        <InlineEditCell
                          ariaLabel={`Low stock alert for ${variantLabel(v, groupOptionIndex)}`}
                          value={v.inventory?.lowStockThreshold ?? null}
                          className="w-20"
                          onSave={(next) =>
                            saveField(v, "lowStockThreshold", next)
                          }
                        />
                      </td>

                      <td className="p-2">
                        {/* Number() drops the column's trailing zeros,
                              so 1.500 reads and edits as 1.5. */}
                        <InlineEditCell
                          ariaLabel={`Weight for ${variantLabel(v, groupOptionIndex)}`}
                          value={v.weight == null ? null : Number(v.weight)}
                          placeholder="0 kg"
                          format={(x) => `${x} kg`}
                          className="w-24"
                          onSave={(next) => saveField(v, "weight", next)}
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
                                aria-label={`Actions for ${variantLabel(v, groupOptionIndex)}`}
                                className="size-8 text-muted-foreground hover:text-foreground"
                              >
                                <MoreVertical className="size-4" />
                              </Button>
                            </DropdownMenuTrigger>

                            <DropdownMenuContent align="end" className="w-52">
                              <DropdownMenuItem onSelect={() => setEditing(v)}>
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
        </>
      )}

      <AlertDialog
        open={!!deleting}
        onOpenChange={(open) => !open && setDeleting(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Delete{" "}
              {deleting ? variantLabel(deleting, groupOptionIndex) : "variant"}?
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

      <VariantPhotoDialog
        open={!!pickingPhotoFor}
        variant={pickingPhotoFor}
        productId={productId}
        label={
          pickingPhotoFor ? variantLabel(pickingPhotoFor, groupOptionIndex) : ""
        }
        onClose={() => setPickingPhotoFor(null)}
      />

      <VariantEditDialog
        open={!!editing}
        variant={editing}
        productId={productId}
        onClose={() => setEditing(null)}
      />
    </div>
  );
}
