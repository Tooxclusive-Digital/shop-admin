// components/InvoiceTemplateLogoUploader.tsx
"use client";

import { useCallback, useMemo, useState } from "react";
import { useDropzone } from "react-dropzone";
import { ImagePlus } from "lucide-react";
import { cn } from "@/lib/utils";
import { AppImage } from "@/shared/ui/app-image";
import { Input } from "@/shared/ui/input";
import {
  SettingsGroup,
  SettingsHint,
  SettingsLabel,
} from "@/shared/ui/settings-group";
import { useInvoiceTemplateLogoUpload } from "../hooks/use-template-logo";
import { Button } from "@/shared/ui/button";
import { useDone } from "@/shared/hooks/use-done";
import {
  MediaLibrary,
  type MediaItem,
} from "@/features/content/files/ui/media-library";
import { useSession } from "next-auth/react";

type Props = {
  initialLogoUrl?: string;
  storeId?: string | null;
};

export default function InvoiceTemplateLogoUploader({
  initialLogoUrl,
  storeId,
}: Props) {
  const [altText, setAltText] = useState("Invoice logo");
  const [error, setError] = useState<string | null>(null);

  const {
    previewSrc: pickedPreview,
    hasSelection,
    isUploading,
    onDrop,
    submit,
    clear,
    setFromLibrary,
  } = useInvoiceTemplateLogoUpload();
  const { data: session } = useSession();
  const [libraryOpen, setLibraryOpen] = useState(false);

  const pickFromLibrary = async (items: MediaItem[]) => {
    const item = items[0];
    if (!item) return;
    setError(null);
    await setFromLibrary({
      url: item.url,
      altText,
      storeId,
      setError: (msg) => setError(msg || null),
    });
  };

  const previewSrc = useMemo(() => {
    if (pickedPreview) return pickedPreview;
    return initialLogoUrl ?? "";
  }, [pickedPreview, initialLogoUrl]);

  const { isDone, show } = useDone();
  const handleSubmit = useCallback(async () => {
    setError(null);

    await submit({
      altText,
      storeId,
      setError: (msg) => setError(msg || null),
      onDone: () => {
        show();
        clear();
      },
    });
  }, [altText, clear, show, storeId, submit]);

  const clearSelected = useCallback(() => {
    setError(null);
    clear();
  }, [clear]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { "image/*": [] },
    multiple: false,
    disabled: isUploading,
  });

  return (
    <SettingsGroup
      stacked
      title="Logo"
      description="Saved on its own, apart from the details above."
    >
      <div
        {...getRootProps()}
        className={cn(
          "col-span-full flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-input p-6 text-center transition-colors",
          isUploading
            ? "cursor-not-allowed opacity-60"
            : "cursor-pointer hover:border-primary",
          isDragActive && "border-primary",
        )}
      >
        <input {...getInputProps()} />

        {previewSrc ? (
          <div className="relative h-24 w-48">
            <AppImage
              src={previewSrc}
              alt={altText || "Invoice logo preview"}
              fill
              sizes="192px"
              className="object-contain"
            />
          </div>
        ) : (
          <ImagePlus className="size-6 text-muted-foreground" aria-hidden />
        )}
        <p className="text-sm text-muted-foreground">
          {isDragActive
            ? "Drop the picture here"
            : hasSelection
              ? "Not saved yet. Choose Save logo to use it."
              : previewSrc
                ? "Drag a new logo here, or click to choose one"
                : "Drag a logo here, or click to choose one"}
        </p>
      </div>

      <div className="col-span-full grid gap-2">
        <SettingsLabel htmlFor="invoice-logo-alt">
          Description (optional)
        </SettingsLabel>
        <Input
          id="invoice-logo-alt"
          value={altText}
          onChange={(e) => setAltText(e.target.value)}
          placeholder="Company logo"
          disabled={isUploading}
        />
        <SettingsHint>Read out to people who can&apos;t see it.</SettingsHint>
      </div>

      <div className="col-span-full flex flex-wrap items-center gap-2">
        <Button
          type="button"
          onClick={handleSubmit}
          isLoading={isUploading}
          busyLabel="Saving"
          doneLabel="Saved"
          isDone={isDone}
          disabled={isUploading || !hasSelection}
        >
          Save logo
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={clearSelected}
          disabled={isUploading || !hasSelection}
        >
          Clear selection
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={isUploading}
          onClick={() => setLibraryOpen(true)}
        >
          Choose from media library
        </Button>
      </div>

      {error && (
        <p className="col-span-full text-sm text-destructive">{error}</p>
      )}

      <MediaLibrary
        open={libraryOpen}
        onClose={() => setLibraryOpen(false)}
        onSelect={pickFromLibrary}
        companyId={session?.user?.companyId ?? ""}
        accept="images"
        session={session}
      />
    </SettingsGroup>
  );
}
