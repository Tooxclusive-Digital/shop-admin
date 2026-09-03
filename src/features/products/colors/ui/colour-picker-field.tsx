"use client";

import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";

/**
 * A native colour input paired with a hex text field, kept in sync.
 *
 * Native on purpose: it opens the OS picker, which on mobile is far
 * better than anything hand-rolled, and it costs nothing. The text
 * field is there for merchants who have a brand hex to paste — the
 * common case for anyone with a style guide.
 */
export function ColourPickerField({
  value,
  onChange,
  id = "colour",
  disabled,
}: {
  value: string;
  onChange: (hex: string) => void;
  id?: string;
  disabled?: boolean;
}) {
  // The native input rejects anything that isn't #RRGGBB, so a
  // half-typed hex would otherwise reset the swatch to black mid-edit.
  const isComplete = /^#[0-9a-fA-F]{6}$/.test(value);

  return (
    <div className="space-y-2">
      <Label htmlFor={id}>Colour</Label>
      <div className="flex items-center gap-3">
        <input
          id={id}
          type="color"
          disabled={disabled}
          value={isComplete ? value : "#000000"}
          onChange={(e) => onChange(e.target.value.toUpperCase())}
          className="size-10 shrink-0 cursor-pointer rounded-md border border-border bg-background p-1 disabled:cursor-not-allowed disabled:opacity-50"
          aria-label="Pick a colour"
        />
        <Input
          value={value}
          disabled={disabled}
          onChange={(e) => {
            const next = e.target.value.trim();
            onChange(next.startsWith("#") ? next : `#${next}`);
          }}
          placeholder="#5C011A"
          spellCheck={false}
          className="font-mono uppercase"
          aria-label="Hex value"
        />
      </div>
    </div>
  );
}

/**
 * A colour swatch.
 *
 * Always bordered: a near-white colour on a white card is otherwise
 * invisible, and merchants do sell ivory and cream.
 */
export function Swatch({
  hex,
  size = "md",
  className = "",
}: {
  hex: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const dimension =
    size === "sm" ? "size-5" : size === "lg" ? "size-10" : "size-7";

  return (
    <span
      aria-hidden
      style={{ backgroundColor: hex }}
      className={`${dimension} shrink-0 rounded-md border border-border ${className}`}
    />
  );
}
