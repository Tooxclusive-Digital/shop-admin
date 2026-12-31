"use client";

import { useState } from "react";
import { Barcode, Printer, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";
import { Button } from "@/shared/ui/button";
import { ToggleGroup, ToggleGroupItem } from "@/shared/ui/toggle-group";
import {
  useBulkGenerateForStore,
  useGenerateLabelsPdf,
  type LabelSheetLayout,
} from "../hooks/use-barcodes";

type RunResult = {
  succeeded: number;
  skipped: number;
  results: { variantId: string }[];
  errors?: { variantId: string; error: string }[];
  allVariantIds: string[];
};

/**
 * Barcode generation for a whole store.
 *
 * This was a page in the Products nav, but its entire substance is three
 * actions a merchant runs occasionally — usually right after an import.
 * A modal beside Import is where they already are when they need it, and
 * it costs the nav one fewer permanent entry.
 */
export function BarcodesModal({
  isOpen,
  onClose,
  storeId,
}: {
  isOpen: boolean;
  onClose: () => void;
  storeId: string;
}) {
  const bulkGenerate = useBulkGenerateForStore();
  const generatePdf = useGenerateLabelsPdf();

  const [lastResult, setLastResult] = useState<RunResult | null>(null);
  const [labelLayout, setLabelLayout] = useState<LabelSheetLayout>("a4_sheet");

  const busy = bulkGenerate.isPending || generatePdf.isPending;

  const close = () => {
    if (busy) return;
    setLastResult(null);
    onClose();
  };

  const run = async (skipExisting: boolean) => {
    try {
      const result = (await bulkGenerate.mutateAsync({
        storeId,
        skipExisting,
      })) as RunResult;

      setLastResult(result);
      toast.success(
        skipExisting
          ? `Done — ${result.succeeded} generated, ${result.skipped} already had barcodes`
          : `Done — ${result.succeeded} barcode pictures redrawn`,
      );
    } catch (e: unknown) {
      toast.error(
        (e as { message?: string })?.message ?? "Failed to generate barcodes",
      );
    }
  };

  const printAll = async () => {
    if (!lastResult?.allVariantIds?.length) return;
    try {
      const pdf = await generatePdf.mutateAsync({
        variantIds: lastResult.allVariantIds,
        layout: labelLayout,
      });
      // Popup blockers drop window.open once it lands after an await.
      if (!window.open(pdf.pdfUrl, "_blank")) {
        toast.error("Allow pop-ups to open the labels PDF.");
      }
    } catch (e: unknown) {
      toast.error(
        (e as { message?: string })?.message ?? "Failed to generate PDF",
      );
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && close()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Barcodes</DialogTitle>
          <DialogDescription>
            Barcodes are generated per variant. Run this after adding or
            importing products.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-1">
          {/* The everyday action gets the full width; the other two
                share a row beneath it. */}
          <div className="space-y-1.5">
            <Button
              onClick={() => run(true)}
              disabled={busy}
              isLoading={bulkGenerate.isPending}
              className="w-full"
            >
              <Barcode className="size-4" />
              Generate missing barcodes
            </Button>
            <p className="text-xs text-muted-foreground">
              Only creates barcodes for variants without one. Safe to run any
              time.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Button
                variant="outline"
                onClick={() => run(false)}
                disabled={busy}
                className="w-full"
              >
                <RefreshCw className="size-4" />
                Redraw pictures
              </Button>
              <p className="text-xs text-muted-foreground">
                Remakes the picture on each product. The numbers stay the same.
              </p>
            </div>

            <div className="space-y-1.5">
              <Button
                variant="outline"
                onClick={printAll}
                disabled={busy || !lastResult?.allVariantIds?.length}
                isLoading={generatePdf.isPending}
                className="w-full"
              >
                <Printer className="size-4" />
                Print all
              </Button>
              <p className="text-xs text-muted-foreground">
                {lastResult?.allVariantIds?.length
                  ? `Labels for all ${lastResult.allVariantIds.length} with a barcode.`
                  : "Generate barcodes first."}
              </p>
            </div>
          </div>

          {/* Two physically different outputs — a sheet you cut by
                hand, or single labels sized for a thermal roll printer
                (Zebra/TSC/Xprinter). Only worth showing once there's
                something to print. */}
          {!!lastResult?.allVariantIds?.length && (
            <div className="space-y-1.5">
              <p className="text-xs font-medium text-foreground">
                Label format
              </p>
              <ToggleGroup
                type="single"
                variant="outline"
                value={labelLayout}
                onValueChange={(v) => {
                  if (v) setLabelLayout(v as LabelSheetLayout);
                }}
                className="w-full"
              >
                <ToggleGroupItem value="a4_sheet" className="flex-1">
                  A4 sheet
                </ToggleGroupItem>
                <ToggleGroupItem value="thermal_40x30" className="flex-1">
                  Thermal roll (40×30mm)
                </ToggleGroupItem>
              </ToggleGroup>
              <p className="text-xs text-muted-foreground">
                {labelLayout === "a4_sheet"
                  ? "Prints on a regular printer — cut labels apart by hand."
                  : "One label per page, sized for a thermal label printer (Zebra, TSC, Xprinter)."}
              </p>
            </div>
          )}

          {/* Result of the last run, including anything that failed —
                a partial success should say which variants did not get
                a barcode rather than reporting a clean finish. */}
          {lastResult && (
            <div className="space-y-2 rounded-lg border border-border bg-muted/30 p-3">
              <p className="text-sm">
                {lastResult.succeeded} barcode
                {lastResult.succeeded === 1 ? "" : "s"} ready
                {lastResult.skipped
                  ? ` · ${lastResult.skipped} already had one`
                  : ""}
              </p>

              {!!lastResult.errors?.length && (
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-destructive">
                    {lastResult.errors.length} failed:
                  </p>
                  {lastResult.errors.map((e) => (
                    <p key={e.variantId} className="text-xs text-destructive">
                      {e.variantId}: {e.error}
                    </p>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={close} disabled={busy}>
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
