"use client";

import { useState } from "react";
import Image from "next/image";
import { Check, Loader2 } from "lucide-react";
import { toast } from "sonner";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";
import { cn } from "@/lib/utils";
import type { ProductVariant } from "../api/product-variants.api";
import { useProductImages } from "../hooks/use-product-images";
import { useProductVariants } from "../hooks/use-product-variants";

/**
 * Picking a photo for one variant, and nothing else.
 *
 * The full edit dialog carried this alongside seven other fields, which
 * meant a merchant opened a form, clicked a picture, and then had to
 * press Save for a change that had already been written — the pick
 * saves on click, so the button was misleading.
 *
 * Here the click is the whole interaction: it saves, waits, and closes.
 */
export function VariantPhotoDialog({
  open,
  variant,
  productId,
  label,
  onClose,
}: {
  open: boolean;
  variant: ProductVariant | null;
  productId: string;
  label: string;
  onClose: () => void;
}) {
  const { images, isLoading } = useProductImages(productId);
  const { updateVariant } = useProductVariants(productId);
  const [assigningId, setAssigningId] = useState<string | null>(null);

  const currentImageId = variant?.image?.id ?? null;

  const pick = async (imageId: string) => {
    if (!variant || assigningId) return;

    setAssigningId(imageId);
    try {
      await updateVariant.mutateAsync({
        variantId: variant.id,
        payload: { existingImageId: imageId },
      });
      toast.success("Photo assigned");
      onClose();
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { error?: { message?: string } } } })
          ?.response?.data?.error?.message ?? "Could not assign that photo";
      toast.error(message);
    } finally {
      setAssigningId(null);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader className="space-y-1">
          <DialogTitle className="text-xl tracking-tight">
            Choose a photo
          </DialogTitle>
          <DialogDescription>
            {label} — pick from this product&apos;s gallery. Variants don&apos;t
            get their own upload.
          </DialogDescription>
        </DialogHeader>

        {isLoading ? (
          <div className="flex items-center gap-2 py-8 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin" />
            Loading photos…
          </div>
        ) : images.length === 0 ? (
          <p className="py-8 text-sm text-muted-foreground">
            No photos on this product yet. Add one from the product&apos;s
            Photos section, then come back to assign it here.
          </p>
        ) : (
          <div className="-mx-1 grid max-h-[60vh] grid-cols-3 gap-3 overflow-y-auto px-1 py-1 sm:grid-cols-4">
            {images.map((img) => {
              const isSelected = currentImageId === img.id;
              const isAssigning = assigningId === img.id;

              return (
                <button
                  key={img.id}
                  type="button"
                  disabled={!!assigningId}
                  onClick={() => pick(img.id)}
                  aria-pressed={isSelected}
                  className={cn(
                    "relative aspect-square overflow-hidden rounded-lg border-2 transition-all",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40",
                    "disabled:cursor-not-allowed",
                    isSelected
                      ? "border-foreground"
                      : "border-transparent hover:border-foreground/30",
                    !!assigningId && !isAssigning && "opacity-50",
                  )}
                >
                  <Image
                    src={img.url}
                    alt={img.altText ?? ""}
                    fill
                    sizes="140px"
                    className="object-cover"
                  />

                  {/* The tick marks what is already assigned; the spinner
                      marks the one being saved. Both sit in the corner so
                      the photo itself stays legible. */}
                  {isAssigning ? (
                    <span className="absolute inset-0 flex items-center justify-center bg-background/60">
                      <Loader2 className="size-5 animate-spin" />
                    </span>
                  ) : isSelected ? (
                    <span className="absolute right-1.5 top-1.5 flex size-5 items-center justify-center rounded-full bg-foreground text-background">
                      <Check className="size-3" />
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
