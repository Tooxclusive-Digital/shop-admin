"use client";

import { useState } from "react";
import { Minus, Plus } from "lucide-react";
import { cn } from "@/lib/utils";

type Props = {
  value: number;
  /** − calls this with value - 1 even at 1, so a picker can drop the
   *  line at 0. Typing only ever commits 1 or more. */
  onChange: (qty: number) => void;
  /** Caps both + and typing, e.g. stock at a transfer's origin. */
  max?: number;
  /** Names the item in the buttons' labels for screen readers. */
  itemName?: string | null;
  className?: string;
};

/**
 * − / typed quantity / +. Typing keeps a draft, so the field can be
 * cleared on the way to a new number without the line dropping to 1
 * or disappearing; blur puts back the last committed value.
 */
export function QuantityStepper({
  value,
  onChange,
  max,
  itemName,
  className,
}: Props) {
  // null while not typing, so the field always follows value.
  const [draft, setDraft] = useState<string | null>(null);
  const name = itemName || "item";

  return (
    <div
      className={cn(
        "flex h-8 shrink-0 items-center rounded-md border bg-background focus-within:ring-1 focus-within:ring-ring",
        className,
      )}
    >
      <button
        type="button"
        aria-label={`One fewer ${name}`}
        onClick={() => onChange(value - 1)}
        className="inline-flex size-8 items-center justify-center text-muted-foreground transition-colors hover:text-foreground"
      >
        <Minus className="size-3.5" />
      </button>
      <input
        aria-label={`Quantity of ${name}`}
        inputMode="numeric"
        value={draft ?? String(value)}
        onFocus={(e) => e.target.select()}
        onChange={(e) => {
          const text = e.target.value.replace(/\D/g, "");
          const n = max != null ? Math.min(Number(text), max) : Number(text);
          if (n < 1) {
            setDraft(text);
            return;
          }
          setDraft(String(n));
          if (n !== value) onChange(n);
        }}
        onBlur={() => setDraft(null)}
        className="w-11 bg-transparent text-center text-sm font-medium tabular-nums outline-none"
      />
      <button
        type="button"
        aria-label={`One more ${name}`}
        disabled={max != null && value >= max}
        onClick={() => onChange(value + 1)}
        className="inline-flex size-8 items-center justify-center text-muted-foreground transition-colors hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40"
      >
        <Plus className="size-3.5" />
      </button>
    </div>
  );
}
