"use client";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { cn } from "@/lib/utils";
import {
  DIMENSION_UNITS,
  asDimensionUnit,
  type DimensionUnit,
} from "../config/dimension-units";

/**
 * Which unit a variant's length, width and height are in. The quote
 * prints it after the sizes, so it has to match what was typed. Closed,
 * it shows the short unit ("cm"), as the size fields do; the list names
 * them in full.
 */
export function DimensionUnitSelect({
  value,
  onChange,
  disabled,
  className,
}: {
  value: string | null | undefined;
  onChange: (next: DimensionUnit) => void;
  disabled?: boolean;
  className?: string;
}) {
  const unit = asDimensionUnit(value);

  return (
    <Select
      value={unit}
      onValueChange={(next) => onChange(asDimensionUnit(next))}
      disabled={disabled}
    >
      <SelectTrigger
        aria-label="Size unit"
        className={cn("w-24 max-w-full px-2.5", className)}
      >
        <SelectValue>{unit}</SelectValue>
      </SelectTrigger>
      <SelectContent>
        {DIMENSION_UNITS.map((u) => (
          <SelectItem key={u.value} value={u.value}>
            {u.label} ({u.value})
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
