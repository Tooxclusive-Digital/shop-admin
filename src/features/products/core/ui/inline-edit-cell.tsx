"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * A table cell that becomes an input when clicked.
 *
 * Editing a variant used to mean opening a dialog, changing one number
 * and closing it — eight times for eight variants. Inline, it is a tab
 * across a row.
 *
 * Saves on blur and on Enter, reverts on Escape, and does nothing at all
 * when the value has not changed, so tabbing through a row never fires a
 * request per cell.
 */
export function InlineEditCell({
  value,
  onSave,
  // "0", not a dash: these are numbers, and an unset price or stock is
  // zero of that thing. A dash reads as missing data.
  placeholder = "0",
  prefix,
  format,
  align = "left",
  ariaLabel,
  disabled,
  // Capped rather than filling the column: a price is at most a handful
  // of characters, and a full-width input made the table read as a form.
  className,
}: {
  /** Numbers accepted as well as strings: prices arrive as strings from
   *  numeric columns, stock as numbers from a SUM. */
  value: string | number | null | undefined;
  onSave: (next: string | null) => Promise<unknown>;
  placeholder?: string;
  prefix?: string;
  /** Formats the value while it is read, not while it is typed — a
   *  merchant edits "90000" but should see it back as ₦90,000.00. */
  format?: (value: string) => string;
  align?: "left" | "right";
  ariaLabel: string;
  disabled?: boolean;
  className?: string;
}) {
  const initial = value == null ? "" : String(value);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(initial);
  const [saving, setSaving] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  // A save elsewhere (the bulk actions, another tab) should be reflected
  // here — but never while the merchant is mid-edit, which would yank
  // the text out from under them.
  useEffect(() => {
    if (!editing) setDraft(initial);
  }, [initial, editing]);

  useEffect(() => {
    if (editing) inputRef.current?.select();
  }, [editing]);

  const commit = async () => {
    const trimmed = draft.trim();
    setEditing(false);

    if (trimmed === initial.trim()) return; // nothing changed

    setSaving(true);
    try {
      await onSave(trimmed === "" ? null : trimmed);
    } catch {
      setDraft(initial); // put the old value back; the caller toasts
    } finally {
      setSaving(false);
    }
  };

  if (!editing) {
    return (
      <button
        type="button"
        disabled={disabled}
        onClick={() => setEditing(true)}
        aria-label={`${ariaLabel}: ${initial || "not set"}`}
        className={cn(
          "group flex h-9 w-32 items-center gap-1.5 rounded-md px-2 text-sm transition-colors",
          "hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40",
          "disabled:pointer-events-none disabled:opacity-60",
          align === "right" && "justify-end",
          className,
        )}
      >
        {saving ? (
          <Loader2 className="size-3.5 shrink-0 animate-spin text-muted-foreground" />
        ) : null}
        <span
          className={cn(
            "truncate tabular-nums",
            !initial && "text-muted-foreground",
          )}
        >
          {/* Symbol only alongside a real figure: a bare "0" is cleaner
              than "₦0" for the many rows a merchant has not filled in. */}
          {initial
            ? format
              ? format(initial)
              : `${prefix ?? ""}${initial}`
            : placeholder}
        </span>
      </button>
    );
  }

  return (
    <div className={cn("relative w-32", className)}>
      {prefix ? (
        <span className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
          {prefix}
        </span>
      ) : null}
      <input
        ref={inputRef}
        autoFocus
        inputMode="decimal"
        aria-label={ariaLabel}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            void commit();
          }
          if (e.key === "Escape") {
            e.preventDefault();
            setDraft(initial);
            setEditing(false);
          }
        }}
        className={cn(
          "h-9 w-full rounded-md border border-ring bg-background px-2 text-sm tabular-nums",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30 focus-visible:ring-inset",
          prefix && "pl-6",
          align === "right" && "text-right",
        )}
      />
    </div>
  );
}
