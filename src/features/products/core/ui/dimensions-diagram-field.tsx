"use client";

import { AppImage } from "@/shared/ui/app-image";
import { useState } from "react";
import { Ruler } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/shared/ui/button";
import { getApiErrorMessage } from "@/shared/lib/get-api-error-message";
import { UploadImageModal } from "@/features/content/files/ui/upload-image-modal";
import { useDimensionsImage } from "../hooks/use-dimensions-image";
import type { PendingDimensionsImage } from "../types/product-spec.type";

/**
 * A drawing of the product's measurements, shown with its Dimensions
 * specs on the storefront. One per product.
 *
 * With a product id it saves as soon as a file is uploaded or removed.
 * On Add Product there is no product yet, so the upload is held by the
 * parent (`pending`) and attached once the product has been created.
 */
export function DimensionsDiagramField({
  productId,
  pending,
  onPendingChange,
}: {
  productId?: string;
  pending?: PendingDimensionsImage | null;
  onPendingChange?: (next: PendingDimensionsImage | null) => void;
}) {
  const [uploadOpen, setUploadOpen] = useState(false);
  const { image, upload, attach, remove } = useDimensionsImage(productId);
  const deferred = !productId;

  const url = deferred ? pending?.url : image?.url;
  const busy = upload.isPending || attach.isPending || remove.isPending;

  const onUpload = async (file: File) => {
    try {
      const uploaded = await upload.mutateAsync(file);
      if (deferred) {
        onPendingChange?.(uploaded);
        return;
      }
      await attach.mutateAsync(uploaded);
      toast.success("Dimensions diagram saved");
    } catch (e) {
      toast.error(getApiErrorMessage(e, "Could not upload the diagram."));
    }
  };

  const onRemove = async () => {
    if (deferred) {
      onPendingChange?.(null);
      return;
    }
    try {
      await remove.mutateAsync();
      toast.success("Dimensions diagram removed");
    } catch (e) {
      toast.error(getApiErrorMessage(e, "Could not remove the diagram."));
    }
  };

  return (
    <>
      <div className="space-y-2 border-t pt-4">
        <p className="text-sm font-medium">Dimensions diagram</p>
        <div className="flex items-start gap-4">
          <div className="flex aspect-4/3 w-32 shrink-0 items-center justify-center overflow-hidden rounded-lg border bg-muted/30">
            {url ? (
              <AppImage
                width={128}
                height={96}
                src={url}
                alt="Dimensions diagram"
                className="h-full w-full object-contain"
              />
            ) : (
              <Ruler className="h-8 w-8 text-muted-foreground" />
            )}
          </div>
          <div className="space-y-2">
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setUploadOpen(true)}
                disabled={busy}
              >
                {upload.isPending || attach.isPending
                  ? "Uploading..."
                  : url
                    ? "Replace diagram"
                    : "Upload diagram"}
              </Button>
              {url ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={onRemove}
                  disabled={busy}
                >
                  Remove
                </Button>
              ) : null}
            </div>
            <p className="text-xs text-muted-foreground">
              Shown with the Dimensions on your product page. PNG, JPEG or
              WebP.
            </p>
          </div>
        </div>
      </div>

      <UploadImageModal
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        title="Upload dimensions diagram"
        description="A drawing of the product with its width, depth and height marked."
        defaultFileName="dimensions"
        onUpload={({ file }) => onUpload(file)}
        isSubmitting={busy}
      />
    </>
  );
}
