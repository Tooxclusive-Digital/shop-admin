"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Button } from "./button";
import { cn } from "@/lib/utils";

type Action =
  | { label: string; href: string; onClick?: never }
  | { label: string; onClick: () => void; href?: never };

type EmptyStateProps = {
  title: React.ReactNode;
  description?: React.ReactNode;
  icon?: React.ReactNode;
  /** A full illustration (e.g. an Open Doodles SVG) shown instead of the small icon circle. */
  illustration?: { src: string; alt: string };
  primaryAction?: Action;
  secondaryAction?: Action;
  className?: string;
  centered?: boolean;
};

function normalizePath(p: string) {
  const clean = p.split("?")[0].split("#")[0];
  return clean !== "/" ? clean.replace(/\/$/, "") : clean;
}

export function EmptyState({
  title,
  description,
  icon,
  illustration,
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
      {illustration ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={illustration.src}
          alt={illustration.alt}
          className="object-contain w-64 mb-6 h-54 sm:h-65 sm:w-80"
        />
      ) : (
        icon && (
          <div className="flex items-center justify-center w-24 h-24 mb-4 border rounded-full bg-muted/40">
            <span className="[&_svg]:h-12 [&_svg]:w-12">{icon}</span>
          </div>
        )
      )}

      <h3 className="text-xl font-semibold">{title}</h3>

      {description && (
        <p className="max-w-lg mt-3 text-base text-muted-foreground">
          {description}
        </p>
      )}

      {(primaryAction || secondaryAction) && (
        <div className="flex flex-wrap justify-center gap-2 mt-6">
          {primaryAction && <ActionButton action={primaryAction} />}
          {secondaryAction && <ActionButton action={secondaryAction} />}
        </div>
      )}
    </div>
  );
}

function ActionButton({ action }: { action: Action }) {
  const pathname = usePathname();

  if ("href" in action) {
    const target = normalizePath(action.href || "");
    const current = normalizePath(pathname || "");

    if (target === current) {
      return (
        <Button
          variant="default"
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
        <Button variant="default">{action.label}</Button>
      </Link>
    );
  }

  return (
    <Button variant="default" onClick={action.onClick}>
      {action.label}
    </Button>
  );
}
