"use client";

import { useRef } from "react";
import { Film, X } from "lucide-react";
import { Button } from "@/shared/ui/button";
import {
  MAX_VIDEO_MB,
  MAX_VIDEO_SECONDS,
  VIDEO_TYPES,
} from "../hooks/use-product-video";

/**
 * The product's video, under its photos: one clip that plays muted on a
 * loop as the gallery's last slide. A new pick uploads on save, like the
 * photos.
 */
export function ProductVideoField({
  src,
  name,
  meta,
  isNew,
  progress,
  heavy,
  error,
  removing,
  disabled,
  onPick,
  onRemove,
}: {
  src: string | null;
  name?: string;
  meta?: string;
  isNew: boolean;
  progress: number | null;
  heavy: boolean;
  error: string | null;
  removing?: boolean;
  disabled?: boolean;
  onPick: (file: File) => void;
  onRemove: () => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const choose = () => inputRef.current?.click();

  return (
    <div className="space-y-2 border-t pt-4">
      <div>
        <div className="text-sm font-medium">Video</div>
        <div className="text-xs text-muted-foreground">
          Optional. Plays muted on a loop after your photos.
        </div>
      </div>

      {src ? (
        <div className="flex items-center gap-3 rounded-lg border p-2">
          <video
            key={src}
            src={src}
            muted
            loop
            autoPlay
            playsInline
            preload="metadata"
            className="h-16 w-28 shrink-0 rounded-md bg-muted object-cover"
          />
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm">{name || "Video"}</div>
            <div className="text-xs text-muted-foreground">
              {progress != null
                ? `Uploading… ${Math.round(progress * 100)}%`
                : [meta, isNew ? "Uploads when you save" : ""]
                    .filter(Boolean)
                    .join(" · ")}
            </div>
            {progress != null ? (
              <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full bg-primary transition-[width]"
                  style={{ width: `${Math.round(progress * 100)}%` }}
                />
              </div>
            ) : null}
          </div>
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={disabled || progress != null}
            onClick={choose}
          >
            Replace
          </Button>
          <Button
            type="button"
            size="icon"
            variant="ghost"
            className="size-8 shrink-0 text-muted-foreground hover:text-destructive"
            aria-label="Remove video"
            disabled={disabled || removing || progress != null}
            onClick={onRemove}
          >
            <X className="size-4" />
          </Button>
        </div>
      ) : (
        <button
          type="button"
          disabled={disabled}
          onClick={choose}
          className="flex w-full items-center gap-3 rounded-lg border border-dashed p-3 text-left transition-colors hover:border-primary disabled:pointer-events-none disabled:opacity-50"
        >
          <span className="flex size-9 shrink-0 items-center justify-center rounded-md border bg-card text-muted-foreground">
            <Film className="size-4" />
          </span>
          <span>
            <span className="block text-sm font-medium">Add a video</span>
            <span className="block text-xs text-muted-foreground">
              {`MP4 or WebM, up to ${MAX_VIDEO_SECONDS} seconds and ${MAX_VIDEO_MB} MB`}
            </span>
          </span>
        </button>
      )}

      {heavy && !error ? (
        <p className="text-xs text-amber-700 dark:text-amber-400">
          This is large for shoppers on mobile data. Under 15 MB loads faster.
        </p>
      ) : null}
      {error ? <p className="text-xs text-destructive">{error}</p> : null}

      <input
        ref={inputRef}
        type="file"
        accept={VIDEO_TYPES.join(",")}
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file) onPick(file);
        }}
      />
    </div>
  );
}
