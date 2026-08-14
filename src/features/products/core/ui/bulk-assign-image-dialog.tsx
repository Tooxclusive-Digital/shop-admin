"use client";

import { useState } from "react";
import Image from "next/image";
import { Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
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
import { toast } from "sonner";

interface BulkAssignImageDialogProps {
  open: boolean;
  productId: string;
  colorValues: string[];
  initialColorValue: string | null;
  onClose: () => void;
}

/** "Assign this photo to every variant where Colour = X" — picks one
 * photo from the product's gallery and applies it to every variant
 * sharing the chosen colour, in one action instead of once per size. */
export function BulkAssignImageDialog({
  open,
  productId,
  colorValues,
  initialColorValue,
  onClose,
}: BulkAssignImageDialogProps) {
  const { images } = useProductImages(productId);
  const { bulkAssignImage } = useProductVariants(productId);
  const [colorValue, setColorValue] = useState<string>(
    initialColorValue ?? colorValues[0] ?? "",
  );
  const [selectedImageId, setSelectedImageId] = useState<string | null>(null);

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
      <DialogContent className="sm:max-w-[520px]">
        <DialogHeader>
          <DialogTitle>Assign photo to a colour</DialogTitle>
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
              <div className="grid grid-cols-5 gap-2">
                {images.map((img) => {
                  const isSelected = selectedImageId === img.id;
                  return (
                    <button
                      key={img.id}
                      type="button"
                      onClick={() => setSelectedImageId(img.id)}
                      className={cn(
                        "relative aspect-square overflow-hidden rounded-md border-2",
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
            disabled={!colorValue || !selectedImageId || bulkAssignImage.isPending}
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
