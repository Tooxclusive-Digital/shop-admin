"use client";

/* eslint-disable @typescript-eslint/no-explicit-any */

import { useMemo, useState } from "react";
import { ChevronDown, ImagePlus, Images, Loader2, Printer } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/shared/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import { useProductVariants } from "../hooks/use-product-variants";
import { useProductOptions } from "../hooks/use-product-options";
import { BulkAssignImageDialog } from "./bulk-assign-image-dialog";
import { ColourGalleryDialog } from "./colour-gallery-dialog";
import InfoTooltip from "@/shared/ui/info-tool-tip";
import {
  useBulkGenerateForProduct,
  useGenerateLabelsPdf,
  type LabelSheetLayout,
} from "../../barcodes/hooks/use-barcodes";

/**
 * Product-wide variant actions.
 *
 * Lifted out of VariantsCard so they can sit in the page header: they
 * act on the whole product, not on the table, and a header is where a
 * merchant looks for actions of that scope.
 *
 * Renders nothing when there are no variants — there is nothing to
 * print or generate against.
 *
 * Print and Generate only: both act on every variant of the product, so
 * they belong with the product's title. Assigning a photo per colour is
 * about the variants themselves and sits with that heading instead —
 * see AssignPhotoToColourButton below.
 */
export function VariantToolbar({ productId }: { productId: string }) {
  const { variants } = useProductVariants(productId);
  const generateAll = useBulkGenerateForProduct();
  const generatePdf = useGenerateLabelsPdf();

  if (variants.length === 0) return null;

  const handleGenerateAll = async () => {
    try {
      const result = await generateAll.mutateAsync({ productId });
      toast.success(
        `Generated ${result.succeeded} barcode${
          result.succeeded !== 1 ? "s" : ""
        }${result.failed > 0 ? `, ${result.failed} failed` : ""}`,
      );
    } catch (e: any) {
      toast.error(e?.message ?? "Failed to generate barcodes");
    }
  };

  const handlePrintLabels = async (layout: LabelSheetLayout) => {
    try {
      const result = await generatePdf.mutateAsync({
        variantIds: variants.map((v) => v.id),
        layout,
      });
      window.open(result.pdfUrl, "_blank");
    } catch (e: any) {
      toast.error(e?.message ?? "Failed to generate labels PDF");
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="relative">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={generatePdf.isPending}
            >
              {generatePdf.isPending ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <Printer className="size-3.5" />
              )}
              Print labels
              <ChevronDown className="size-3.5" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start">
            <DropdownMenuItem onSelect={() => handlePrintLabels("a4_sheet")}>
              A4 sheet
              <span className="ml-auto text-xs text-muted-foreground">
                Cut by hand
              </span>
            </DropdownMenuItem>
            <DropdownMenuItem
              onSelect={() => handlePrintLabels("thermal_40x30")}
            >
              Thermal roll
              <span className="ml-auto text-xs text-muted-foreground">
                40×30mm
              </span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        <span className="absolute -right-1.5 -top-1.5 z-10 [&_svg]:ml-0 [&_svg]:rounded-full [&_svg]:bg-background">
          <InfoTooltip content="Opens a printable PDF with a barcode label for every variant of this product — one per variant, ready to stick on stock. Choose an A4 sheet to cut by hand, or a thermal-roll layout for a Zebra/TSC/Xprinter label printer. The barcodes are drawn as the PDF is made, so you can print labels whether or not you have generated barcodes first." />
        </span>
      </div>

      <div className="relative">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={handleGenerateAll}
          disabled={generateAll.isPending}
        >
          {generateAll.isPending ? (
            <Loader2 className="size-3.5 animate-spin" />
          ) : null}
          Generate all barcodes
        </Button>
        <span className="absolute -right-1.5 -top-1.5 z-10 [&_svg]:ml-0 [&_svg]:rounded-full [&_svg]:bg-background">
          <InfoTooltip content="Gives every variant of this product a barcode number and saves its image, so it can be scanned at the till or on a stock count. A variant that already has a barcode keeps the number it has — running this again is safe and only fills in the ones still missing." />
        </span>
      </div>
    </div>
  );
}

/**
 * The two colour-photo actions, which sit above the variants table.
 *
 * They are easy to confuse — both put photos against a colour — so the
 * labels name the thing each produces rather than the act of assigning:
 *
 *   Set colour thumbnail → the ONE photo every variant of that colour
 *     points at (variants.imageId), shown on the variant row and the
 *     swatch.
 *   Set colour gallery   → the SEVERAL photos the storefront shows when
 *     a shopper picks that colour.
 *
 * Separate from VariantToolbar because these act on the variants rather
 * than the product. Renders nothing when there is no colour option.
 */
export function AssignPhotoToColourButton({
  productId,
}: {
  productId: string;
}) {
  const { variants } = useProductVariants(productId);
  const { options } = useProductOptions(productId);
  const [bulkAssignFor, setBulkAssignFor] = useState<string | null>(null);
  const [galleryOpen, setGalleryOpen] = useState(false);

  // Whichever option is actually named Colour — a shared photo makes
  // sense per colour, not per size or material.
  const colorOptionIndex = useMemo(() => {
    const sorted = [...options].sort((a, b) => a.position - b.position);
    return sorted.findIndex((o) =>
      (o.name ?? "").trim().toLowerCase().includes("colo"),
    );
  }, [options]);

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

  // The colour option itself, for the gallery dialog — which works in
  // option-value IDs rather than the value strings the bulk-assign
  // dialog uses, because that is what the tagging is keyed to.
  const colourOption = useMemo(() => {
    if (colorOptionIndex === -1) return null;
    const sorted = [...options].sort((a, b) => a.position - b.position);
    return sorted[colorOptionIndex] ?? null;
  }, [options, colorOptionIndex]);

  if (colorValues.length === 0) return null;

  return (
    <div className="flex flex-wrap items-center gap-2">
      {/* Two neighbouring buttons that both put photos against a colour,
          which is genuinely confusing until you know that one sets the
          single thumbnail and the other the whole gallery. The labels
          say which, and the tooltips say what each is for. */}
      <div className="relative">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setBulkAssignFor(colorValues[0])}
        >
          <ImagePlus className="size-3.5" />
          Set colour thumbnail
        </Button>
        <span className="absolute -right-1.5 -top-1.5 z-10 [&_svg]:ml-0 [&_svg]:rounded-full [&_svg]:bg-background">
          <InfoTooltip content="The single photo shown on the variant row and in the colour swatch. Picks one photo and applies it to every variant of that colour at once — so Navy / S, Navy / M and Navy / L all get it without setting each one." />
        </span>
      </div>

      {colourOption?.values?.length ? (
        <div className="relative">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setGalleryOpen(true)}
          >
            <Images className="size-3.5" />
            Set colour gallery
          </Button>
          <span className="absolute -right-1.5 -top-1.5 z-10 [&_svg]:ml-0 [&_svg]:rounded-full [&_svg]:bg-background">
            <InfoTooltip content="The set of photos a shopper sees when they pick this colour on your storefront — the five Navy shots, the five Clay shots. Drag to order them; the first is that colour's main photo. Leave a colour empty and the product's own photos are shown instead." />
          </span>
        </div>
      ) : null}

      <BulkAssignImageDialog
        open={!!bulkAssignFor}
        productId={productId}
        variants={variants}
        colorOptionIndex={colorOptionIndex}
        colorValues={colorValues}
        initialColorValue={bulkAssignFor}
        onClose={() => setBulkAssignFor(null)}
      />

      {colourOption?.values?.length ? (
        <ColourGalleryDialog
          open={galleryOpen}
          productId={productId}
          optionValues={colourOption.values}
          optionName={colourOption.name ?? "Colour"}
          onClose={() => setGalleryOpen(false)}
        />
      ) : null}
    </div>
  );
}
