"use client";

import { useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { Kanban } from "lucide-react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useAuthPermissions } from "@/lib/auth/use-permissions";
import { hasPermission } from "@/lib/auth/has-permission";
import { useNavContext } from "@/features/admin-nav/hooks/use-nav-context";
import { useLinkedDeal } from "../hooks/use-pipeline";
import { AddQuoteToDealDialog } from "./add-quote-to-deal-dialog";

/**
 * Under a quote's title. On a quote made for a deal: which deal, and the
 * stage it's at, for anyone who can see deals; sending and converting
 * the quote move it. On a quote with no deal, for companies with
 * Follow-ups and people who can change deals: a way to add it to one.
 */
export function QuoteDealLink({
  quote,
}: {
  quote: {
    id: string;
    quoteNumber: string | null;
    storeId: string;
    dealId?: string | null;
    customerName?: string | null;
    customerEmail?: string | null;
    status?: string;
  };
}) {
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const { permissions } = useAuthPermissions();
  const { data: nav } = useNavContext(session, axios);
  const [adding, setAdding] = useState(false);
  const dealId = quote.dealId ?? null;
  const canSee = hasPermission(permissions, ["deals.read"]);
  const { data } = useLinkedDeal(dealId, canSee);

  if (dealId) {
    if (!data) return null;
    const { deal, stage, customer } = data;
    return (
      <p className="-mt-3 flex items-center gap-2 text-sm text-muted-foreground">
        <Kanban className="size-4" aria-hidden />
        For the deal{" "}
        <Link
          href={`/sales/pipeline/${deal.id}`}
          className="font-semibold text-foreground hover:underline"
        >
          {deal.title}
        </Link>
        {customer && <span>· {customer.displayName}</span>}
        {stage && <span>· {stage.name}</span>}
      </p>
    );
  }

  const canAdd =
    nav?.plugins?.follow_ups === true &&
    quote.status !== "archived" &&
    hasPermission(permissions, ["deals.update", "quotes.read"]);
  if (!canAdd) return null;

  return (
    <>
      <p className="-mt-3 flex items-center gap-2 text-sm text-muted-foreground">
        <Kanban className="size-4" aria-hidden />
        Not on a deal yet ·
        <button
          type="button"
          onClick={() => setAdding(true)}
          className="font-semibold text-primary hover:underline"
        >
          Add to a deal
        </button>
      </p>
      <AddQuoteToDealDialog
        quoteId={quote.id}
        quoteNumber={quote.quoteNumber}
        storeId={quote.storeId}
        customerName={
          quote.customerName?.trim() || quote.customerEmail || "The customer"
        }
        canCreateDeal={hasPermission(permissions, ["deals.create"])}
        canAssignOthers={hasPermission(permissions, ["deals.read_all"])}
        open={adding}
        onOpenChange={setAdding}
      />
    </>
  );
}
