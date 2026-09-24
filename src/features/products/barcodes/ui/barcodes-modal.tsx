"use client";

import { useState } from "react";
import { AlertTriangle, Barcode, Printer, RefreshCw } from "lucide-react";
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
  const [confirmingRegen, setConfirmingRegen] = useState(false);
  const [labelLayout, setLabelLayout] = useState<LabelSheetLayout>("a4_sheet");

  const busy = bulkGenerate.isPending || generatePdf.isPending;

  const close = () => {
    if (busy) return;
    setConfirmingRegen(false);
    setLastResult(null);
    onClose();
  };

  const run = async (skipExisting: boolean) => {
    setConfirmingRegen(false);
    try {
      const result = (await bulkGenerate.mutateAsync({
        storeId,
        skipExisting,
      })) as RunResult;

      setLastResult(result);
      toast.success(
        skipExisting
          ? `Done — ${result.succeeded} generated, ${result.skipped} already had barcodes`
          : `Done — ${result.succeeded} barcodes regenerated`,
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

        {confirmingRegen ? (
          <div className="space-y-3 rounded-lg border border-destructive/40 bg-destructive/5 p-4">
            <div className="flex items-center gap-2 text-destructive">
              <AlertTriangle className="size-4" />
              <p className="text-sm font-semibold">
                This overwrites every existing barcode
              </p>
            </div>
            <p className="text-sm text-muted-foreground">
              Labels you have already printed will no longer scan correctly.
            </p>
            <div className="flex gap-2">
              <Button
                variant="destructive"
                size="sm"
                onClick={() => run(false)}
                disabled={busy}
              >
                Yes, regenerate all
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setConfirmingRegen(false)}
                disabled={busy}
              >
                Cancel
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-4 py-1">
            {/* The safe, everyday action gets the full width; the two
                sharper ones share a row beneath it. */}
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
                  onClick={() => setConfirmingRegen(true)}
                  disabled={busy}
                  className="w-full"
                >
                  <RefreshCw className="size-4" />
                  Regenerate all
                </Button>
                <p className="text-xs text-muted-foreground">
                  Overwrites existing barcodes.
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
        )}

        <DialogFooter>
          <Button variant="outline" onClick={close} disabled={busy}>
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
