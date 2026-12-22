import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import {
  CheckCircle2,
  CircleDashed,
  AlertCircle,
  Info,
  Circle,
  type LucideIcon,
} from "lucide-react";

import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center justify-center rounded-full border px-2 py-0.5 text-[12px] font-medium w-fit whitespace-nowrap shrink-0 [&>svg]:size-3 gap-1 [&>svg]:pointer-events-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] transition-[color,box-shadow] overflow-hidden",
  {
    variants: {
      variant: {
        // Base
        default: "border-transparent bg-primary text-primary-foreground",
        secondary: "border-transparent bg-secondary text-secondary-foreground",
        destructive: "border-transparent bg-destructive text-white",
        outline: "text-foreground border-border",

        // ── Semantic status variants (Monday.com status-column palette) ──
        // One fixed meaning per color, reused identically everywhere a
        // status renders — see shared/lib/status-variants.ts for the single
        // source of truth mapping each domain's actual status strings here.

        // Green #00c875 — done, paid, fulfilled, completed, active, dispatched
        success:
          "bg-[#00c875]/10 text-[#007a48] border-[#00c875]/25 dark:bg-[#00c875]/15 dark:text-[#4ade80] dark:border-[#00c875]/30",

        // Orange #fdab3d — working on it: pending, awaiting, in progress, lay-buy
        warning:
          "bg-[#fdab3d]/10 text-[#a15c00] border-[#fdab3d]/25 dark:bg-[#fdab3d]/15 dark:text-[#fdab3d] dark:border-[#fdab3d]/30",

        // Red #e2445c — stuck: cancelled, refunded, failed, overdue, void-negative
        danger:
          "bg-[#e2445c]/10 text-[#b91c3c] border-[#e2445c]/25 dark:bg-[#e2445c]/15 dark:text-[#f87189] dark:border-[#e2445c]/30",

        // Slate-cyan #0891b2 — deliberately distinct hue from the brand
        // primary (#0050a3, also blue) and from purple (Catlog/Kuda
        // territory); in transit, processing, informational/neutral-active
        info: "bg-[#0891b2]/10 text-[#0891b2] border-[#0891b2]/25 dark:bg-[#0891b2]/15 dark:text-[#67e8f9] dark:border-[#0891b2]/30",

        // Brand primary state — reserved for genuinely brand-tied states,
        // not general "in progress" (that's info/blue above)
        primary:
          "bg-primary/10 text-primary border-primary/20 dark:bg-primary/15 dark:text-primary-foreground dark:border-primary/30",

        // Grey #c4c4c4 — neutral, draft, on hold, unknown, inactive
        muted:
          "bg-[#c4c4c4]/20 text-gray-600 border-[#c4c4c4]/40 dark:bg-gray-800 dark:text-gray-400 dark:border-gray-700",

        // Brand blue — how many are waiting, never a status
        count:
          "h-5 min-w-5 border-transparent bg-primary px-1.5 py-1 text-[11px] font-bold text-primary-foreground tabular-nums",

        // keep old names as aliases so nothing breaks
        pending:
          "bg-[#fdab3d]/10 text-[#a15c00] border-[#fdab3d]/25 dark:bg-[#fdab3d]/15 dark:text-[#fdab3d] dark:border-[#fdab3d]/30",
        completed:
          "bg-[#00c875]/10 text-[#007a48] border-[#00c875]/25 dark:bg-[#00c875]/15 dark:text-[#4ade80] dark:border-[#00c875]/30",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

// One icon per semantic variant — reinforces the color for colorblind users
// and at a glance in dense tables. Set icon={false} to omit, or pass icon={X}
// to override.
const VARIANT_ICON: Partial<Record<NonNullable<VariantProps<typeof badgeVariants>["variant"]>, LucideIcon>> = {
  success: CheckCircle2,
  completed: CheckCircle2,
  warning: CircleDashed,
  pending: CircleDashed,
  danger: AlertCircle,
  info: Info,
  primary: Circle,
};

function Badge({
  className,
  variant,
  asChild = false,
  icon,
  children,
  ...props
}: React.ComponentProps<"span"> &
  VariantProps<typeof badgeVariants> & {
    asChild?: boolean;
    icon?: LucideIcon | false;
  }) {
  const Comp = asChild ? Slot : "span";
  // Slot requires a single child, so skip the auto-icon when asChild is used —
  // callers passing asChild are wrapping a single custom element already.
  const Icon = asChild
    ? null
    : icon === false
      ? null
      : (icon ?? VARIANT_ICON[variant ?? "default"]);

  return (
    <Comp
      data-slot="badge"
      className={cn(badgeVariants({ variant }), className)}
      {...props}
    >
      {Icon ? <Icon /> : null}
      {children}
    </Comp>
  );
}

export { Badge, badgeVariants };
