"use client";

import { useAutosaveDraft } from "../context/autosave-context";
import type { StoreThemeStatus } from "../../core/config/api";

/** Where the merchant's changes stand, in one short line. */
export function SaveState({ status }: { status?: StoreThemeStatus }) {
  const { isSaving, error } = useAutosaveDraft();

  let words = "";
  if (isSaving) words = "Saving…";
  else if (error) words = "Couldn’t save. Check your internet.";
  else if (!status) words = "";
  else if (!status.published.exists)
    words = "Not open yet. Only you can see your changes.";
  else if (status.isPaused) words = "Your shop is offline.";
  else if (status.hasDraftChanges) words = "Saved. Not live yet.";
  else words = "Everything is live.";

  return (
    <p
      role="status"
      className={
        error && !isSaving
          ? "truncate text-xs text-destructive"
          : "truncate text-xs text-muted-foreground"
      }
    >
      {words}
    </p>
  );
}
