import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * A record's facts, one line each (icon, muted label, value), two
 * columns from sm up. Lighter than a card of labelled fields: no title,
 * no label on its own line. Use for the who/when/where of a record.
 */
export function FactList({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("grid gap-x-6 gap-y-2 sm:grid-cols-2", className)}>
      {children}
    </div>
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
  return (
    <div className={cn("flex gap-2.5", wide && "sm:col-span-2")}>
      <Icon className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
      <div className="min-w-0 text-sm">
        <span className="text-muted-foreground">{label}</span>{" "}
        <span className="wrap-break-word">{children}</span>
      </div>
    </div>
  );
}
