"use client";

import { useQuery } from "@tanstack/react-query";
import { CornerDownRight } from "lucide-react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import type {
  DestinationVariant,
  MatchSource,
  TransferMatch,
} from "../types/transfer.type";

const HOW: Record<MatchSource, string> = {
  linked: "matched before",
  barcode: "same barcode",
  name: "same name and options",
};

/**
 * Between stores: what each line becomes in the destination store
 * (docs/transfers/plan.md, phase 3). Asked again whenever the lines or
 * either end change; nothing is asked within one store.
 */
export function useTransferMatch(
  fromLocationId: string | undefined,
  toLocationId: string | undefined,
  variantIds: string[],
  enabled: boolean,
) {
  const axios = useAxiosAuth();
  const ids = [...new Set(variantIds)].sort();
  return useQuery({
    queryKey: [
      "inventory",
      "transfer-match",
      fromLocationId,
      toLocationId,
      ids,
    ],
    enabled: enabled && !!fromLocationId && !!toLocationId && ids.length > 0,
    placeholderData: (prev) => prev,
    queryFn: async (): Promise<TransferMatch> => {
      const res = await axios.post("/api/inventory/transfers/match", {
        fromLocationId,
        toLocationId,
        variantIds: ids,
      });
      return res.data.data;
    },
  });
}

export function variantLabel(v: {
  productName?: string | null;
  title?: string | null;
}) {
  const variant = v.title && v.title !== "Default Title" ? v.title : null;
  return [v.productName ?? "Product", variant].filter(Boolean).join(" · ");
}

/**
 * Under a line, between stores: the destination store's product it
 * becomes, and how it was matched; or, with none, that a Draft copy is
 * made when it's dispatched. `onPick` offers choosing another.
 */
export function DestinationLine({
  storeName,
  variant,
  how,
  created,
  onPick,
  pending,
}: {
  storeName: string;
  variant: DestinationVariant | null | undefined;
  /** How it was matched; left out when someone picked it. */
  how?: MatchSource | null;
  /** The transfer made this product (shown after dispatch). */
  created?: boolean;
  onPick?: () => void;
  /** Still asking for the matches. */
  pending?: boolean;
}) {
  return (
    <div className="flex items-start gap-1.5 pl-1 text-xs text-muted-foreground">
      <CornerDownRight className="mt-0.5 size-3.5 shrink-0" />
      <div className="min-w-0">
        {pending && !variant ? (
          <span>Finding it in {storeName}…</span>
        ) : variant ? (
          <span>
            In {storeName}:{" "}
            <span className="text-foreground">{variantLabel(variant)}</span>
            {variant.sku ? ` (${variant.sku})` : ""}
            {created
              ? " · new draft from this transfer"
              : how
                ? ` · ${HOW[how]}`
                : ""}
          </span>
        ) : (
          <span>
            Not in {storeName} yet: a Draft copy is made there when it&apos;s
            dispatched.
          </span>
        )}
        {onPick && (
          <button
            type="button"
            onClick={onPick}
            className="ml-1.5 font-medium text-foreground underline-offset-2 hover:underline [font-size:inherit]"
          >
            {variant ? "Change" : "Pick one"}
          </button>
        )}
      </div>
    </div>
  );
}
