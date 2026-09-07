"use client";

/* eslint-disable @typescript-eslint/no-explicit-any */

import { useMemo, useState } from "react";
import { ImagePlus, Loader2, Printer } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/shared/ui/button";
import { useProductVariants } from "../hooks/use-product-variants";
import { useProductOptions } from "../hooks/use-product-options";
import { BulkAssignImageDialog } from "./bulk-assign-image-dialog";
import {
  useBulkGenerateForProduct,
  useGenerateLabelsPdf,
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

  const handlePrintLabels = async () => {
    try {
      const result = await generatePdf.mutateAsync({
        variantIds: variants.map((v) => v.id),
      });
      window.open(result.pdfUrl, "_blank");
    } catch (e: any) {
      toast.error(e?.message ?? "Failed to generate labels PDF");
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={handlePrintLabels}
        disabled={generatePdf.isPending}
      >
        {generatePdf.isPending ? (
          <Loader2 className="size-3.5 animate-spin" />
        ) : (
          <Printer className="size-3.5" />
        )}
        Print labels
      </Button>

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
    </div>
  );
}

/**
 * Assigning one photo to every variant of a colour.
 *
 * Separate from VariantToolbar because it belongs with the Variants
 * heading rather than the product's: it acts on the variants, not the
 * product. Renders nothing when there is no colour option.
 */
export function AssignPhotoToColourButton({
  productId,
}: {
  productId: string;
}) {
  const { variants } = useProductVariants(productId);
  const { options } = useProductOptions(productId);
  const [bulkAssignFor, setBulkAssignFor] = useState<string | null>(null);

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

  if (colorValues.length === 0) return null;

  return (
    <>
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => setBulkAssignFor(colorValues[0])}
      >
        <ImagePlus className="size-3.5" />
        Assign photo to colour
      </Button>

      <BulkAssignImageDialog
        open={!!bulkAssignFor}
        productId={productId}
        variants={variants}
        colorOptionIndex={colorOptionIndex}
        colorValues={colorValues}
        initialColorValue={bulkAssignFor}
        onClose={() => setBulkAssignFor(null)}
      />
    </>
  );
}
