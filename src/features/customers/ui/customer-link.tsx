"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Pencil, UserRound } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";

const stop = (e: React.SyntheticEvent) => e.stopPropagation();

/**
 * A customer's name in a list row or card. In a list it opens a small
 * menu (View customer, Edit customer) rather than leaving the page: the
 * name sits in a row that opens the order or invoice, and a click meant
 * for the row kept landing on the customer instead. `asLink` keeps the
 * plain link for places with no row underneath, like the order page's
 * customer card. The menu's clicks stop at the name, so the row's own
 * navigation doesn't fire as well; the menu renders in a portal, but
 * React still bubbles its events through the row. Without a customer id
 * it's plain text.
 */
export function CustomerLink({
  customerId,
  className,
  children,
  asLink = false,
}: {
  customerId?: string | null;
  className?: string;
  children: React.ReactNode;
  asLink?: boolean;
}) {
  const router = useRouter();

  if (!customerId) return <span className={className}>{children}</span>;

  const href = `/customers/${customerId}`;

  if (asLink) {
    return (
      <Link
        href={href}
        className={cn("text-primary underline", className)}
        onClick={stop}
        onPointerDown={stop}
      >
        {children}
      </Link>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className={cn(
          // The table's own text size: globals.css gives every button 15px.
          "max-w-full cursor-pointer text-left [font-size:inherit] text-primary underline decoration-dotted underline-offset-2",
          className,
        )}
        onClick={stop}
        onPointerDown={stop}
      >
        {children}
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="start"
        className="w-44"
        onClick={stop}
        onPointerDown={stop}
      >
        <DropdownMenuItem onSelect={() => router.push(href)}>
          <UserRound className="size-4" />
          View customer
        </DropdownMenuItem>
        <DropdownMenuItem
          onSelect={() => router.push(`${href}#customer-details`)}
        >
          <Pencil className="size-4" />
          Edit customer
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
