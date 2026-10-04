"use client";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { cn } from "@/lib/utils";
import { STATUS_LABEL } from "../types/product.type";

const STATUSES = ["draft", "active", "archived"] as const;

const DOT: Record<(typeof STATUSES)[number], string> = {
  draft: "bg-amber-500",
  active: "bg-emerald-500",
  archived: "bg-foreground/25",
};

/**
 * The product's status, beside the save button on both product pages.
 * Add showed an unlabelled dropdown in its sidebar and Edit needed Edit,
 * pick, Done; this is one control in the same place on both, saved with
 * the rest of the form.
 */
export function ProductStatusSelect({
  value,
  onChange,
}: {
  value: string | undefined;
  onChange: (value: string) => void;
}) {
  return (
    <div className="flex items-center gap-2">
      {/* Hidden on phones so the footer stays one row beside the
          assistant button; the trigger keeps its accessible name. */}
      <span className="hidden text-sm text-muted-foreground sm:inline">
        Status
      </span>
      <Select value={value ?? "draft"} onValueChange={onChange}>
        <SelectTrigger className="w-auto gap-2 sm:w-36" aria-label="Status">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {STATUSES.map((s) => (
            <SelectItem key={s} value={s}>
              <span className="inline-flex items-center gap-2">
                <span
                  aria-hidden
                  className={cn("size-1.5 rounded-full", DOT[s])}
                />
                {STATUS_LABEL[s]}
              </span>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
