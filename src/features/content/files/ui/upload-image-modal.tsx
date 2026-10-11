"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  FormEvent,
  useEffectEvent,
} from "react";
import Image from "next/image";
import { useDropzone } from "react-dropzone";
import { UploadCloud, ImageIcon, X } from "lucide-react";

import { FormModal } from "@/shared/ui/form-modal";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import { cn } from "@/lib/utils";

type UploadPayload = {
  file: File;
  fileName: string;
  mimeType: string;
  // optional metadata
  altText?: string | null;
  folder?: string | null;
  tag?: string | null;
};

type UploadImageModalProps = {
  open: boolean;
  onClose: () => void;

  title?: string;
  description?: string;

  // ✅ NEW: client uploads file -> presign PUT -> finalize
  /** Called once per file; with `multiple`, once for each, in order. */
  onUpload: (payload: UploadPayload) => Promise<void> | void;

  isSubmitting?: boolean;
  defaultFileName?: string;

  /** Several images at once, each named after its own file. */
  multiple?: boolean;
  /** With `multiple`: the most that can be picked (e.g. the room left). */
  maxFiles?: number;
};

type Picked = { id: string; file: File; preview: string };

function sanitizeFileName(name: string) {
  return (name || "upload")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/[^a-zA-Z0-9._-]/g, "")
    .slice(0, 120);
}

function revoke(url: string | null | undefined) {
  if (url?.startsWith("blob:")) URL.revokeObjectURL(url);
}

export function UploadImageModal({
  open,
  onClose,
  title = "Upload image",
  description = "Upload an image to your files library.",
  onUpload,
  isSubmitting = false,
  defaultFileName,
  multiple = false,
  maxFiles,
}: UploadImageModalProps) {
  // One image: picked[0], renamable. Several: each keeps its own name.
  const [picked, setPicked] = useState<Picked[]>([]);
  const [fileName, setFileName] = useState<string>(defaultFileName ?? "");
  // "2 of 5" while several upload; null otherwise.
  const [progress, setProgress] = useState<{ at: number; of: number } | null>(
    null,
  );
  const [error, setError] = useState<string | null>(null);

  const limit = multiple ? Math.max(1, maxFiles ?? Infinity) : 1;
  const busy = isSubmitting || progress !== null;

  const canSubmit = useMemo(() => {
    if (multiple) return picked.length > 0;
    return Boolean(picked[0] && fileName.trim().length >= 3);
  }, [multiple, picked, fileName]);

  const resetState = useEffectEvent(() => {
    setPicked((prev) => {
      prev.forEach((p) => revoke(p.preview));
      return [];
    });
    setFileName(defaultFileName ?? "");
    setProgress(null);
    setError(null);
  });

  useEffect(() => {
    if (!open) resetState();
  }, [open]);

  const onDrop = useCallback(
    (acceptedFiles: File[]) => {
      if (!acceptedFiles?.length) return;
      setError(null);

      const toPick = (f: File): Picked => ({
        id: `${f.name}:${f.size}:${f.lastModified}:${Math.random()}`,
        file: f,
        preview: URL.createObjectURL(f),
      });

      if (!multiple) {
        const f = acceptedFiles[0];
        setPicked((prev) => {
          prev.forEach((p) => revoke(p.preview));
          return [toPick(f)];
        });
        if (!fileName) setFileName(f.name || `upload-${Date.now()}.jpg`);
        return;
      }

      const room = Math.max(0, limit - picked.length);
      if (acceptedFiles.length > room) {
        setError(
          `Only ${limit} ${limit === 1 ? "photo" : "photos"} can be added here.`,
        );
      }
      const added = acceptedFiles.slice(0, room).map(toPick);
      setPicked((prev) => [...prev, ...added]);
    },
    [multiple, fileName, limit, picked.length],
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { "image/*": [] },
    multiple,
  });

  const remove = (id: string) =>
    setPicked((prev) => {
      const gone = prev.find((p) => p.id === id);
      revoke(gone?.preview);
      return prev.filter((p) => p.id !== id);
    });

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!canSubmit || busy) return;

    if (!multiple) {
      const first = picked[0];
      const finalName = sanitizeFileName(fileName.trim());
      if (!first || !finalName) return;

      await onUpload({
        file: first.file,
        fileName: finalName,
        mimeType: first.file.type || "image/jpeg",
      });
      onClose();
      return;
    }

    // One after another, each taken off the list once it's up, so a
    // failure leaves only what still needs uploading.
    const queue = [...picked];
    for (let i = 0; i < queue.length; i++) {
      const p = queue[i];
      setProgress({ at: i + 1, of: queue.length });
      try {
        await onUpload({
          file: p.file,
          fileName: sanitizeFileName(
            p.file.name || `upload-${Date.now()}-${i}.jpg`,
          ),
          mimeType: p.file.type || "image/jpeg",
        });
        remove(p.id);
      } catch (err) {
        console.error("Upload failed", err);
        setError(
          `Couldn't upload ${p.file.name || "a photo"}. The rest are still here to try again.`,
        );
        setProgress(null);
        return;
      }
    }
    setProgress(null);
    onClose();
  };

  const submitLabel = progress
    ? `Uploading ${progress.at} of ${progress.of}…`
    : multiple && picked.length > 1
      ? `Upload ${picked.length} photos`
      : "Upload";

  const dropzone = (
    <div
      {...getRootProps()}
      className={cn(
        "border rounded-xl w-full flex flex-col items-center justify-center p-6",
        "border-dashed cursor-pointer hover:border-primary transition-colors",
        isDragActive && "border-primary",
        busy && "pointer-events-none opacity-60",
      )}
    >
      <input {...getInputProps()} />

      {!multiple && picked[0] ? (
        <div className="relative h-44 w-full overflow-hidden rounded-lg bg-muted">
          <Image
            src={picked[0].preview}
            alt="Preview"
            fill
            className="object-cover"
          />
        </div>
      ) : !multiple || picked.length === 0 ? (
        <div className="flex h-44 w-full items-center justify-center rounded-lg bg-muted/30">
          <ImageIcon className="h-10 w-10 text-muted-foreground" />
        </div>
      ) : null}

      <div
        className={cn(
          "text-center text-sm text-muted-foreground",
          (!multiple || picked.length === 0) && "mt-4",
        )}
      >
        {isDragActive ? (
          <p className="text-primary">Drop the files here…</p>
        ) : (
          <div className="flex flex-col items-center gap-2">
            <UploadCloud className="h-5 w-5" />
            <p>
              {multiple
                ? picked.length
                  ? "Drop or click to add more"
                  : "Drag & drop photos, or click to choose several"
                : "Drag & drop or click to upload"}
            </p>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <FormModal
      open={open}
      onClose={onClose}
      title={title}
      description={description}
      mode="create"
      onSubmit={handleSubmit}
      isSubmitting={busy}
      submitLabel={submitLabel}
    >
      <div className="space-y-4">
        {multiple && picked.length > 0 ? (
          <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4">
            {picked.map((p) => (
              <li
                key={p.id}
                className="relative aspect-square overflow-hidden rounded-lg border bg-muted"
              >
                <Image
                  src={p.preview}
                  alt={p.file.name}
                  fill
                  className="object-cover"
                />
                <button
                  type="button"
                  onClick={() => remove(p.id)}
                  disabled={busy}
                  aria-label={`Remove ${p.file.name}`}
                  className="absolute top-1.5 right-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-background/90 shadow hover:bg-background disabled:opacity-50"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </li>
            ))}
          </ul>
        ) : null}

        {dropzone}

        {!multiple ? (
          <div className="space-y-2">
            <Label>File name</Label>
            <Input
              value={fileName}
              onChange={(e) => setFileName(e.target.value)}
              placeholder="e.g. homepage-hero.jpg"
            />
            <p className="text-xs text-muted-foreground">
              Tip: keep it descriptive. Extension is recommended.
            </p>
          </div>
        ) : null}

        {error ? (
          <p className="text-xs text-destructive">{error}</p>
        ) : !canSubmit ? (
          <p className="text-xs text-muted-foreground">
            {multiple
              ? "Choose one or more images to upload."
              : "Select an image and set a file name to upload."}
          </p>
        ) : null}
      </div>
    </FormModal>
  );
}
