"use client";

import { useEffect, useRef, useState } from "react";
import { Info } from "lucide-react";

import { Tooltip, TooltipContent, TooltipTrigger } from "@/shared/ui/tooltip";
import { cn } from "@/lib/utils";

/**
 * A labelled value that becomes an input when tapped.
 *
 * The same interaction as InlineEditCell in the variants table, but bound
 * to a form field rather than a save call. A simple product's details sit
 * inside the product form, which saves everything at once from its own
 * button — there is no per-field endpoint to hit, and on Add Product
 * there is not yet a product to hit it on.
 *
 * So this commits to form state on blur or Enter and reverts on Escape.
 * What it borrows from the table is the feel: a row of values you read,
 * not a wall of boxes you fill.
 */
export function InlineEditField({
  label,
  hint,
  value,
  onChange,
  placeholder = "0",
  prefix,
  inputMode = "text",
  disabled,
  error,
}: {
  label: string;
  /** Explains an abbreviated label, the way the variants table does. */
  hint?: string;
  value: string | number | null | undefined;
  onChange: (next: string) => void;
  placeholder?: string;
  prefix?: string;
  inputMode?: "text" | "decimal" | "numeric";
  disabled?: boolean;
  error?: string;
}) {
  const initial = value == null ? "" : String(value);
  const [editing, setEditing] = useState(false);
  // Only meaningful while editing. Outside of that the field renders from
  // `initial`, so a change from elsewhere — a form reset, the product
  // finishing loading — is picked up without an effect syncing it back,
  // and nothing can yank the text out mid-edit.
  const [draft, setDraft] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (editing) inputRef.current?.select();
  }, [editing]);

  const beginEdit = () => {
    setDraft(initial);
    setEditing(true);
  };

  const commit = () => {
    setEditing(false);
    const trimmed = draft.trim();
    if (trimmed === initial.trim()) return; // nothing changed
    onChange(trimmed);
  };

  return (
    <div className="space-y-1">
      {hint ? (
        <Tooltip>
          <TooltipTrigger asChild>
            <span className="inline-flex cursor-help items-center gap-1 text-xs font-medium text-muted-foreground">
              {label}
              <Info className="size-3.5" aria-hidden />
            </span>
          </TooltipTrigger>
          <TooltipContent side="top" className="max-w-64">
            {hint}
          </TooltipContent>
        </Tooltip>
      ) : (
        <span className="text-xs font-medium text-muted-foreground">
          {label}
        </span>
      )}

      {editing ? (
        <div className="relative">
          {prefix ? (
            <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
              {prefix}
            </span>
          ) : null}
          <input
            ref={inputRef}
            autoFocus
            inputMode={inputMode}
            aria-label={label}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={commit}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                commit();
              }
              if (e.key === "Escape") {
                e.preventDefault();
                setDraft(initial);
                setEditing(false);
              }
            }}
            className={cn(
              "h-9 w-full rounded-md border border-ring bg-background px-2.5",
              "text-sm font-medium tabular-nums",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30 focus-visible:ring-inset",
              prefix && "pl-7",
            )}
          />
        </div>
      ) : (
        <button
          type="button"
          disabled={disabled}
          onClick={beginEdit}
          aria-label={`${label}: ${initial || "not set"}`}
          className={cn(
            "flex h-9 w-full items-center rounded-md border border-transparent px-2.5 text-left",
            "text-sm font-medium tabular-nums transition-colors",
            "hover:border-input hover:bg-muted/50",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40",
            "disabled:pointer-events-none disabled:opacity-60",
            error && "border-destructive",
          )}
        >
          <span
            className={cn(
              "truncate",
              !initial && "font-normal text-muted-foreground",
            )}
          >
            {initial ? `${prefix ?? ""}${initial}` : placeholder}
          </span>
        </button>
      )}

      {error ? <p className="text-xs text-destructive">{error}</p> : null}
    </div>
  );
}
