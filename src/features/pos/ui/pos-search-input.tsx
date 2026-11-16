"use client";

import { forwardRef, type KeyboardEvent } from "react";
import { PiMagnifyingGlass } from "react-icons/pi";
import { cn } from "@/lib/utils";

type Props = {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  size?: "sm" | "default" | "lg";
  onKeyDown?: (e: KeyboardEvent<HTMLInputElement>) => void;
};

// Mirrors SelectTrigger's own size scale exactly (see select.tsx's
// data-[size=*] classes) rather than the shared Input component's
// unrelated h-10/md:h-12 breakpoint-based sizing — the two were never
// going to line up next to each other since they're driven by two
// different systems. A one-off input here, styled by hand, is the
// simplest way to actually share one sizing system with the Select
// beside it instead of overriding one component to chase the other.
const SIZE_CLASSES: Record<NonNullable<Props["size"]>, string> = {
  sm: "h-[38px]",
  default: "h-12",
  lg: "h-15",
};

export const PosSearchInput = forwardRef<HTMLInputElement, Props>(
  function PosSearchInput(
    { value, onChange, placeholder, size = "sm", onKeyDown },
    ref,
  ) {
    return (
      <div className="relative w-full">
        <PiMagnifyingGlass
          size={18}
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
        />
        <input
          ref={ref}
          type="text"
          data-tour="till-search"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder={placeholder}
          className={cn(
            "w-full min-w-0 rounded-md border border-input bg-card pl-9 pr-3 text-sm shadow-xs outline-none transition-[color,box-shadow]",
            "placeholder:text-muted-foreground",
            "focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/20",
            "disabled:cursor-not-allowed disabled:opacity-50",
            SIZE_CLASSES[size],
          )}
        />
      </div>
    );
  },
);
