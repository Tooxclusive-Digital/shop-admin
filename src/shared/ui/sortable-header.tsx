"use client";

import { Button } from "@/shared/ui/button";
import { ChevronUpDown } from "@/shared/ui/chevron-up-down";
import { Column } from "@tanstack/react-table";
import { cn } from "@/lib/utils";

interface SortableHeaderProps<TData> {
  column: Column<TData, unknown>;
  title: string;
  className?: string;
}

export function SortableHeader<TData>({
  column,
  title,
  className,
}: SortableHeaderProps<TData>) {
  return (
    <Button
      variant="ghost"
      className={cn(
        "flex h-auto items-center gap-1 p-0 align-baseline text-[13px] leading-[inherit] font-medium text-muted-foreground hover:bg-transparent hover:text-foreground [&_svg]:size-3",
        className
      )}
      onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
    >
      {title}
      <ChevronUpDown direction={column.getIsSorted() as "asc" | "desc"} />
    </Button>
  );
}
