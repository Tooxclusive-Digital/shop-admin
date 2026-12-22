import { cn } from "@/lib/utils";
import { ChevronsUpDown } from "lucide-react";

export function ChevronUpDown({
  direction,
  className,
}: {
  direction?: "asc" | "desc" | null;
  className?: string;
}) {
  return (
    <ChevronsUpDown
      size={14}
      className={cn(
        "transition-all",
        direction ? "text-foreground" : "text-muted-foreground/60",
        direction === "asc" && "rotate-180", // optional: flip when ascending
        className
      )}
    />
  );
}
