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
  icon,
  format,
  size = "default",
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
  /** Sits beside the label, naming the field faster than the word does. */
  icon?: React.ReactNode;
  /** Formats the value while it is being read, not while it is typed —
   *  a merchant edits "100000" but should see it back as a real figure. */
  format?: (value: string) => string;
  /** "hero" is the headline figure in a card header — same interaction,
   *  set at a size worth reading first. */
  size?: "default" | "hero";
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
    <div className={cn(size === "default" && "space-y-1")}>
      {!label ? null : hint ? (
        <Tooltip>
          <TooltipTrigger asChild>
            <span className="inline-flex cursor-help items-center gap-1.5 text-xs font-medium text-muted-foreground">
              {icon}
              {label}
              <Info className="size-3.5" aria-hidden />
            </span>
          </TooltipTrigger>
          <TooltipContent side="top" className="max-w-64">
            {hint}
          </TooltipContent>
        </Tooltip>
      ) : (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
          {icon}
          {label}
        </span>
      )}

      {editing ? (
        <div
          className={cn("relative", size === "default" && "w-32 max-w-full")}
        >
          {prefix ? (
            <span
              className={cn(
                "pointer-events-none absolute top-1/2 -translate-y-1/2 text-muted-foreground",
                size === "hero"
                  ? "left-2.5 text-3xl font-bold"
                  : "left-2.5 text-sm",
              )}
            >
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
              "w-full rounded-md border border-ring bg-background tabular-nums",
              size === "hero"
                ? "h-11 px-2.5 text-3xl font-bold tracking-tight"
                : "h-9 px-2.5 text-sm font-medium",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30 focus-visible:ring-inset",
              prefix && (size === "hero" ? "pl-10" : "pl-7"),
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
            "flex items-center rounded-md border border-transparent text-left",
            size === "hero" ? "w-auto" : "w-32 max-w-full",
            "tabular-nums transition-colors",
            size === "hero"
              ? "h-11 px-2.5 text-3xl font-bold tracking-tight"
              : "h-9 px-2.5 text-sm font-medium",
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
            {initial
              ? format
                ? format(initial)
                : `${prefix ?? ""}${initial}`
              : placeholder}
          </span>
        </button>
      )}

      {error ? <p className="text-xs text-destructive">{error}</p> : null}
    </div>
  );
}
