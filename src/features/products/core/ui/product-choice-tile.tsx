"use client";

import { cn } from "@/lib/utils";

/**
 * A described choice in the product form's sidebar: an icon that takes
 * the brand colour when chosen, a title, and a line saying what it means.
 * Used two to a row for the product type (a radio) and for linked
 * products (a tab picking which list shows below).
 */
export function ProductChoiceTile({
  selected,
  onSelect,
  icon,
  title,
  body,
  mode = "radio",
  count,
  controls,
}: {
  selected: boolean;
  onSelect: () => void;
  icon: React.ReactNode;
  title: string;
  body: string;
  /** radio: picks a value. tab: picks which panel shows. */
  mode?: "radio" | "tab";
  /** Shown in place of the radio dot, e.g. how many are linked. */
  count?: number;
  /** For a tab, the id of the panel it shows. */
  controls?: string;
}) {
  return (
    <button
      type="button"
      role={mode}
      aria-checked={mode === "radio" ? selected : undefined}
      aria-selected={mode === "tab" ? selected : undefined}
      aria-controls={controls}
      onClick={onSelect}
      className={cn(
        "relative flex h-full w-full flex-col items-start gap-2.5 rounded-xl border p-3.5 text-left transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
        selected
          ? "border-primary ring-1 ring-primary"
          : "hover:border-foreground/30",
      )}
    >
      {count !== undefined ? (
        <span
          className={cn(
            "absolute top-3.5 right-3.5 min-w-5 rounded-full px-1.5 text-center text-xs font-medium tabular-nums leading-5",
            selected
              ? "bg-primary text-primary-foreground"
              : "bg-muted text-muted-foreground",
          )}
        >
          {count}
          <span className="sr-only"> linked</span>
        </span>
      ) : (
        <span
          aria-hidden
          className={cn(
            "absolute top-3.5 right-3.5 flex size-4 items-center justify-center rounded-full border",
            selected && "border-primary bg-primary",
          )}
        >
          {selected ? (
            <span className="size-1.5 rounded-full bg-white" />
          ) : null}
        </span>
      )}
      <span
        aria-hidden
        className={cn(
          "flex size-9 items-center justify-center rounded-lg border [&_svg]:size-[18px]",
          selected ? "text-primary" : "text-muted-foreground",
        )}
      >
        {icon}
      </span>
      <span className="min-w-0">
        <span className="block text-sm font-semibold">{title}</span>
        <span className="mt-0.5 block text-sm text-muted-foreground">
          {body}
        </span>
      </span>
    </button>
  );
}
