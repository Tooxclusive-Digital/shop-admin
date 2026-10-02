"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Inbox } from "lucide-react";
import { Button } from "./button";
import { cn } from "@/lib/utils";

type Action =
  | { label: string; href: string; onClick?: never }
  | { label: string; onClick: () => void; href?: never };

type EmptyStateProps = {
  title: React.ReactNode;
  description?: React.ReactNode;
  /** The page's own icon (a bag for orders, a box for products). Falls
   * back to an inbox. */
  icon?: React.ReactNode;
  primaryAction?: Action;
  secondaryAction?: Action;
  className?: string;
  centered?: boolean;
};

function normalizePath(p: string) {
  const clean = p.split("?")[0].split("#")[0];
  return clean !== "/" ? clean.replace(/\/$/, "") : clean;
}

/**
 * "Nothing here yet": the page's icon in a small outlined tile (the same
 * tile the Plugins, Integrations and Payment method cards use), a title,
 * a sentence, and up to two actions. It replaced Open Doodles
 * illustrations, a different character per page.
 */
export function EmptyState({
  title,
  description,
  icon,
  primaryAction,
  secondaryAction,
  className,
  centered = true,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "w-full",
        centered
          ? "flex min-h-[60vh] flex-col items-center justify-center p-8 text-center"
          : "p-8",
        className,
      )}
    >
      <span
        aria-hidden
        className="flex size-12 shrink-0 items-center justify-center rounded-xl border bg-card text-muted-foreground shadow-xs [&_svg]:size-6"
      >
        {icon ?? <Inbox />}
      </span>

      <h3 className="mt-5 text-lg font-semibold text-foreground">{title}</h3>

      {description && (
        <p className="mt-1.5 max-w-md text-sm leading-relaxed text-muted-foreground">
          {description}
        </p>
      )}

      {(primaryAction || secondaryAction) && (
        <div className="mt-5 flex flex-wrap justify-center gap-2">
          {primaryAction && <ActionButton action={primaryAction} />}
          {secondaryAction && (
            <ActionButton action={secondaryAction} variant="outline" />
          )}
        </div>
      )}
    </div>
  );
}

function ActionButton({
  action,
  variant = "default",
}: {
  action: Action;
  /** The second action is outlined, so the first one leads. */
  variant?: "default" | "outline";
}) {
  const pathname = usePathname();

  if ("href" in action) {
    const target = normalizePath(action.href || "");
    const current = normalizePath(pathname || "");

    if (target === current) {
      return (
        <Button
          variant={variant}
          onClick={() => {
            // ✅ hard reload when linking to same page
            if (action.href) {
              window.location.href = action.href;
            }
          }}
        >
          {action.label}
        </Button>
      );
    }

    return (
      <Link href={action.href || "#"}>
        <Button variant={variant}>{action.label}</Button>
      </Link>
    );
  }

  return (
    <Button variant={variant} onClick={action.onClick}>
      {action.label}
    </Button>
  );
}
