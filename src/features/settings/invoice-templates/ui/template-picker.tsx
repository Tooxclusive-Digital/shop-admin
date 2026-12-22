"use client";

import { cn } from "@/lib/utils";
import { Skeleton } from "@/shared/ui/skeleton";
import { Badge } from "@/shared/ui/badge";
import type { InvoiceTemplate } from "../types/invoice-template.type";

/** The invoice designs to choose from; the one picked shows in the preview. */
export function TemplatePicker({
  templates,
  value,
  onChange,
  loading,
}: {
  templates: InvoiceTemplate[];
  value: string | null;
  onChange: (id: string) => void;
  loading?: boolean;
}) {
  if (loading) {
    return (
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Skeleton className="h-16 w-full" />
        <Skeleton className="h-16 w-full" />
      </div>
    );
  }

  return (
    <div
      role="radiogroup"
      aria-label="Invoice template"
      className="grid grid-cols-1 gap-3 sm:grid-cols-2"
    >
      {templates.map((t) => {
        const active = value === t.id;
        return (
          <button
            key={t.id}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(t.id)}
            className={cn(
              "flex cursor-pointer items-start justify-between gap-3 rounded-lg border p-4 text-left transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
              active
                ? "border-primary ring-1 ring-primary"
                : "hover:border-foreground/30",
            )}
          >
            <span className="min-w-0">
              <span className="block text-sm font-medium">{t.name}</span>
              <span className="mt-0.5 block text-[13px] text-muted-foreground">
                Version {t.version.replace(/^v/i, "")}
              </span>
            </span>
            <span className="flex shrink-0 gap-1.5">
              {t.isDefault && <Badge variant="secondary">Default</Badge>}
              {t.isDeprecated && <Badge variant="outline">Old</Badge>}
            </span>
          </button>
        );
      })}
    </div>
  );
}
