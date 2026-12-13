"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { Button } from "@/shared/ui/button";

/** A value to read out or paste, e.g. a tracking number, with a copy button. */
export function CopyValue({ value, label }: { value: string; label: string }) {
  const [copied, setCopied] = useState(false);

  return (
    <span className="inline-flex items-center gap-1">
      <span className="font-medium tracking-wide tabular-nums">{value}</span>
      <Button
        variant="ghost"
        size="icon"
        className="size-7"
        aria-label={copied ? `${label} copied` : `Copy ${label.toLowerCase()}`}
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(value);
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
          } catch {
            // Copying can be blocked; the value is on screen.
          }
        }}
      >
        {copied ? (
          <Check className="size-3.5" />
        ) : (
          <Copy className="size-3.5" />
        )}
      </Button>
    </span>
  );
}
