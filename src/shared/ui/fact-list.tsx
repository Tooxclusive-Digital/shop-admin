"use client";

import { createContext, useContext } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

const StackedContext = createContext(false);

/**
 * A record's facts (icon, muted label, value), two columns from sm up.
 * Lighter than a card of labelled fields: no title. Inline by default,
 * label and value on one line; `stacked` puts the label above its value,
 * for values that are badges, carry an edit button or run long.
 */
export function FactList({
  children,
  stacked = false,
  className,
}: {
  children: React.ReactNode;
  stacked?: boolean;
  className?: string;
}) {
  return (
    <StackedContext.Provider value={stacked}>
      <div
        className={cn(
          "grid gap-x-6 sm:grid-cols-2",
          stacked ? "gap-y-3" : "gap-y-2",
          className,
        )}
      >
        {children}
      </div>
    </StackedContext.Provider>
  );
}

export function Fact({
  icon: Icon,
  label,
  children,
  wide,
}: {
  icon: LucideIcon;
  label: string;
  children: React.ReactNode;
  /** Both columns, for notes and other long values. */
  wide?: boolean;
}) {
  const stacked = useContext(StackedContext);
  return (
    <div className={cn("flex gap-2.5", wide && "sm:col-span-2")}>
      <Icon className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
      {stacked ? (
        <div className="min-w-0">
          <div className="text-xs text-muted-foreground">{label}</div>
          <div className="text-sm wrap-break-word">{children}</div>
        </div>
      ) : (
        <div className="min-w-0 text-sm">
          <span className="text-muted-foreground">{label}</span>{" "}
          <span className="wrap-break-word">{children}</span>
        </div>
      )}
    </div>
  );
}
