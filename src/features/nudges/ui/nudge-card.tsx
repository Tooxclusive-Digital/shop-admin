// features/nudges/ui/nudge-card.tsx
"use client";

import { X, Sparkles, AlertTriangle, PackageX, Truck, Receipt } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/shared/ui/button";
import type { Nudge, NudgeType } from "../types/nudge.types";

const ICON_BY_TYPE: Record<NudgeType, typeof Sparkles> = {
  abandoned_cart_value: PackageX,
  low_stock_top_seller: AlertTriangle,
  dispatch_backlog: Truck,
  invoice_overdue: Receipt,
};

const CLASS_BY_SEVERITY: Record<Nudge["severity"], string> = {
  info: "bg-primary/10 text-primary",
  warning: "bg-amber-500/10 text-amber-600",
  critical: "bg-red-500/10 text-red-600",
};

const HREF_BY_TYPE: Record<NudgeType, string> = {
  abandoned_cart_value: "/sales/abandoned-carts",
  low_stock_top_seller: "/inventory",
  dispatch_backlog: "/sales/orders",
  invoice_overdue: "/sales/invoices",
};

type NudgeCardProps = {
  nudge: Nudge;
  onDismiss: (nudgeId: string) => void;
  delayMs?: number;
  compact?: boolean;
};

export function NudgeCard({ nudge, onDismiss, delayMs = 0, compact = false }: NudgeCardProps) {
  const Icon = ICON_BY_TYPE[nudge.type] ?? Sparkles;

  return (
    <div
      style={{ animationDelay: `${delayMs}ms` }}
      className={cn(
        "relative flex items-start justify-between gap-3 rounded-2xl w-full",
        "text-sm animate-in slide-in-from-right-8 fade-in duration-500 fill-mode-both",
        compact ? "px-3 py-2.5" : "px-4 py-3",
        CLASS_BY_SEVERITY[nudge.severity],
      )}
    >
      <div className="flex items-start min-w-0 gap-3">
        <Icon className="w-4 h-4 mt-0.5 shrink-0" />
        <div className="min-w-0">
          <p className="font-medium">{nudge.title}</p>
          <p className="mt-0.5 text-sm opacity-80">{nudge.body}</p>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <Button
          asChild
          size="sm"
          variant="clean"
          className="h-8 text-sm border-current"
        >
          <a href={HREF_BY_TYPE[nudge.type]}>View</a>
        </Button>

        <button
          type="button"
          onClick={() => onDismiss(nudge.id)}
          className="transition-opacity opacity-60 hover:opacity-100"
          aria-label="Dismiss"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
