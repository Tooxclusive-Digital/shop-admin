"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { Check, Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/shared/ui/dialog";
import { Button } from "@/shared/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { cn } from "@/lib/utils";
import { useProductImages } from "../hooks/use-product-images";
import { useProductVariants } from "../hooks/use-product-variants";
import { ProductVariant } from "../api/product-variants.api";
import { toast } from "sonner";

interface BulkAssignImageDialogProps {
  open: boolean;
  productId: string;
  variants: ProductVariant[];
  colorOptionIndex: number;
  colorValues: string[];
  initialColorValue: string | null;
  onClose: () => void;
}

function getColorValue(v: ProductVariant, colorOptionIndex: number) {
  if (colorOptionIndex === 0) return v.option1 ?? "";
  if (colorOptionIndex === 1) return v.option2 ?? "";
  if (colorOptionIndex === 2) return v.option3 ?? "";
  return "";
}

/** Whichever image the variants of this colour already point at — the
 * most common one wins if they somehow disagree — so the dialog opens
 * showing what's currently assigned instead of a blind, unselected pick. */
function currentImageIdForColor(
  variants: ProductVariant[],
  colorOptionIndex: number,
  colorValue: string,
) {
  if (colorOptionIndex === -1 || !colorValue) return null;

  const counts = new Map<string, number>();
  for (const v of variants) {
    if (getColorValue(v, colorOptionIndex).trim() !== colorValue) continue;
    const imageId = (v as ProductVariant & { image?: { id: string } }).image
      ?.id;
    if (!imageId) continue;
    counts.set(imageId, (counts.get(imageId) ?? 0) + 1);
  }

  let best: string | null = null;
  let bestCount = 0;
  for (const [imageId, count] of counts) {
    if (count > bestCount) {
      best = imageId;
      bestCount = count;
    }
  }
  return best;
}

/** "Assign this photo to every variant where Colour = X" — picks one
 * photo from the product's gallery and applies it to every variant
 * sharing the chosen colour, in one action instead of once per size. */
export function BulkAssignImageDialog({
  open,
  productId,
  variants,
  colorOptionIndex,
  colorValues,
  initialColorValue,
  onClose,
}: BulkAssignImageDialogProps) {
  const { images } = useProductImages(productId);
  const { bulkAssignImage } = useProductVariants(productId);
  const [colorValue, setColorValue] = useState<string>(
    initialColorValue ?? colorValues[0] ?? "",
  );
  const [selectedImageId, setSelectedImageId] = useState<string | null>(() =>
    currentImageIdForColor(
      variants,
      colorOptionIndex,
      initialColorValue ?? colorValues[0] ?? "",
    ),
  );

  // Re-derive the current assignment whenever the merchant switches colour
  // within the dialog, so it always reflects that colour's actual photo.
  useEffect(() => {
    setSelectedImageId(
      currentImageIdForColor(variants, colorOptionIndex, colorValue),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [colorValue]);

  const handleAssign = async () => {
    if (!colorValue || !selectedImageId) return;
    try {
      const result = await bulkAssignImage.mutateAsync({
        imageId: selectedImageId,
        optionValue: colorValue,
      });
      toast.success(
        `Photo assigned to ${result.updatedCount} variant${result.updatedCount === 1 ? "" : "s"}`,
      );
      onClose();
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : "Could not assign photo";
      toast.error(message);
    }
  };

  return (
    <Dialog
      key={initialColorValue ?? "none"}
      open={open}
      onOpenChange={(v) => (!v ? onClose() : null)}
    >
      <DialogContent className="sm:max-w-[640px]">
        <DialogHeader>
          <DialogTitle>Set colour thumbnail</DialogTitle>
          <DialogDescription>
            One photo, applied to every variant of this colour — Navy / S, Navy
            / M and Navy / L all get it. This is the photo shown on the variant
            row and in the colour swatch.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">
              Colour
            </label>
            <Select value={colorValue} onValueChange={setColorValue}>
              <SelectTrigger>
                <SelectValue placeholder="Select a colour" />
              </SelectTrigger>
              <SelectContent>
                {colorValues.map((c) => (
                  <SelectItem key={c} value={c}>
                    {c}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">
              Photo
            </label>
            {images.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                No photos on this product yet — upload one first.
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {images.map((img) => {
                  const isSelected = selectedImageId === img.id;
                  return (
                    <button
                      key={img.id}
                      type="button"
                      onClick={() => setSelectedImageId(img.id)}
                      className={cn(
                        "relative h-24 w-24 shrink-0 overflow-hidden rounded-lg border-2 sm:h-28 sm:w-28",
                        isSelected
                          ? "border-primary"
                          : "border-transparent hover:border-muted-foreground/40",
                      )}
                    >
                      <Image
                        src={img.url}
                        alt={img.altText ?? "Product photo"}
                        fill
                        className="object-cover"
                      />
                      {isSelected ? (
                        <span className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-primary text-primary-foreground">
                          <Check className="h-3 w-3" />
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <DialogFooter className="mt-2">
          <Button type="button" variant="clean" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="button"
            onClick={handleAssign}
            disabled={
              !colorValue || !selectedImageId || bulkAssignImage.isPending
            }
          >
            {bulkAssignImage.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : null}
            Assign
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
