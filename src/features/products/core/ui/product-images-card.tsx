"use client";

import Image from "next/image";
import { EDGE } from "@/shared/config/section-edges";
import { useDropzone } from "react-dropzone";
import { Image as ImageIcon, UploadCloud, X } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { SectionHeading } from "@/shared/ui/section-heading";
import { cn } from "@/lib/utils";
import type { ProductImageEditor } from "../hooks/use-product-image-editor";

/**
 * The product editor's Images card — upload, media library, remove, and
 * "Set default" — driven by useProductImageEditor. The media library
 * dialog itself stays with the page, which owns the session.
 */
export function ProductImagesCard({
  images,
  onOpenLibrary,
}: {
  images: ProductImageEditor;
  onOpenLibrary: () => void;
}) {
  const {
    displayImages,
    defaultIndex,
    maxImages,
    canAddMore,
    deletingImageId,
    error,
    addFiles,
    removeNewImage,
    deleteSavedImage,
    setDefaultIndex,
  } = images;

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop: (files) => void addFiles(files),
    accept: { "image/*": [] },
    multiple: maxImages > 1,
    maxFiles: maxImages,
    disabled: !canAddMore,
  });

  return (
    <div className={`rounded-lg border p-4 space-y-4 ${EDGE.media}`}>
      <SectionHeading>{`Images (up to ${maxImages})`}</SectionHeading>

      <Button
        type="button"
        variant="outline"
        size="sm"
        className="w-full"
        disabled={!canAddMore}
        onClick={onOpenLibrary}
      >
        <ImageIcon className="mr-2 h-4 w-4" />
        Choose from media library
      </Button>

      <div
        {...getRootProps()}
        className={cn(
          "border rounded-lg w-full flex flex-col items-center justify-center p-6",
          "border-dashed",
          canAddMore && "cursor-pointer hover:border-primary",
        )}
      >
        <input {...getInputProps()} />

        {displayImages.length ? (
          <div className="grid grid-cols-3 gap-2 w-full">
            {displayImages.map((img, idx) => (
              <div
                key={img.id ?? `new-${img.localIdx}`}
                className={cn(
                  "relative rounded-lg overflow-hidden border",
                  idx === defaultIndex ? "ring-2 ring-primary" : "",
                )}
              >
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (img.isNew) removeNewImage(img.localIdx);
                    else if (img.id) void deleteSavedImage(img.id);
                  }}
                  disabled={!!deletingImageId}
                  className="absolute top-1 right-1 z-10 rounded-full bg-background/80 p-1 hover:bg-background disabled:opacity-50"
                  aria-label="Remove image"
                >
                  <X className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setDefaultIndex(idx);
                  }}
                  className="absolute bottom-1 left-1 z-10 rounded-md bg-background/80 px-2 py-1 text-xs hover:bg-background"
                >
                  {idx === defaultIndex ? "Default" : "Set default"}
                </button>

                <Image
                  src={img.src}
                  alt="Product image"
                  className="h-24 w-full object-cover"
                  width={220}
                  height={220}
                />
              </div>
            ))}
          </div>
        ) : (
          <div className="flex h-40 w-full items-center justify-center rounded-lg bg-muted/30">
            <ImageIcon className="h-10 w-10 text-muted-foreground" />
          </div>
        )}

        <div className="mt-4 text-center text-sm text-muted-foreground">
          {!canAddMore ? (
            <p>{`Limit reached — remove one to add another`}</p>
          ) : isDragActive ? (
            <p className="text-primary">Drop the files here…</p>
          ) : (
            <div className="flex flex-col items-center gap-2">
              <UploadCloud className="h-5 w-5" />
              <p>{`Drag & drop or click to upload (up to ${maxImages})`}</p>
            </div>
          )}
        </div>
      </div>

      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  );
}
