"use client";

import { Loader2 } from "lucide-react";

/**
 * The product forms' photo grid. Five across on a desktop so a full
 * gallery of 40 stays a short block in the side column; four on a phone.
 */
export const PHOTO_GRID_CLASS = "grid w-full grid-cols-4 gap-2 sm:grid-cols-5";

/**
 * Stand-ins for photos still being converted to WebP. A batch of phone
 * photos takes a few seconds, and with nothing on screen it looked as if
 * the drop hadn't worked.
 */
export function PreparingPhotoTiles({ count }: { count: number }) {
  return Array.from({ length: count }, (_, i) => (
    <div
      key={`preparing-${i}`}
      className="flex aspect-square items-center justify-center rounded-lg border bg-muted/40"
      role="status"
      aria-label="Preparing photo"
    >
      <Loader2 className="size-4 animate-spin text-muted-foreground" />
    </div>
  ));
}
