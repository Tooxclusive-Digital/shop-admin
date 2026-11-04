"use client";

import Link from "next/link";
import { cn } from "@/lib/utils";

/**
 * A customer's name in a list row or card, linking to their page, styled
 * like the Payments table's customer link. The click (and the mobile
 * row's pointer handler) stops here so the row's own navigation doesn't
 * fire as well. Without a customer id it's plain text.
 */
export function CustomerLink({
  customerId,
  className,
  children,
}: {
  customerId?: string | null;
  className?: string;
  children: React.ReactNode;
}) {
  if (!customerId) return <span className={className}>{children}</span>;

  return (
    <Link
      href={`/customers/${customerId}`}
      className={cn("text-primary underline", className)}
      onClick={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
    >
      {children}
    </Link>
  );
}
