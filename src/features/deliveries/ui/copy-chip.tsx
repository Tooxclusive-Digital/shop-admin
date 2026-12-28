"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

/**
 * A code to read out or paste (a tracking number, a courier's number):
 * the whole chip copies it. Safe inside a clickable row: the click stops
 * here.
 */
export function CopyChip({
  value,
  label,
  className,
}: {
  value: string;
  /** What it is, for screen readers: "Tracking number". */
  label: string;
  className?: string;
}) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      toast(label, { description: value });
    }
  };

  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        void copy();
      }}
      onPointerDown={(e) => e.stopPropagation()}
      onKeyDown={(e) => e.stopPropagation()}
      aria-label={
        copied ? `${label} copied` : `Copy ${label.toLowerCase()} ${value}`
      }
      title={`Copy ${label.toLowerCase()}`}
      className={cn(
        "group inline-flex h-7 items-center gap-1.5 rounded-md border bg-background px-2 font-mono text-[12.5px] font-medium tracking-wide text-foreground transition-colors hover:bg-muted",
        className,
      )}
    >
      {value}
      {copied ? (
        <Check className="size-3.5" aria-hidden />
      ) : (
        <Copy
          className="size-3.5 text-muted-foreground transition-colors group-hover:text-foreground"
          aria-hidden
        />
      )}
    </button>
  );
}
