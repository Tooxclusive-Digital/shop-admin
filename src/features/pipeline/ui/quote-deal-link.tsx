"use client";

import Link from "next/link";
import { Kanban } from "lucide-react";
import { useAuthPermissions } from "@/lib/auth/use-permissions";
import { hasPermission } from "@/lib/auth/has-permission";
import { useLinkedDeal } from "../hooks/use-pipeline";

/**
 * On a quote made for a deal: which deal, and the stage it's at, for
 * anyone who can see deals. Sending and converting the quote move it.
 */
export function QuoteDealLink({ dealId }: { dealId: string | null }) {
  const { permissions } = useAuthPermissions();
  const canSee = hasPermission(permissions, ["deals.read"]);
  const { data } = useLinkedDeal(dealId, canSee);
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
