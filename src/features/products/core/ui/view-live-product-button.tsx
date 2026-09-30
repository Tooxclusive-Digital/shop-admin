"use client";

import { ExternalLink } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/shared/ui/tooltip";
import { useLiveStoreUrl } from "@/features/online-store/customiser/hooks/use-live-store-url";

type LiveProduct = {
  slug?: string | null;
  status?: string | null;
  channels?: string[] | null;
};

/**
 * "View live product" for an editor's page header: opens the product on
 * the store's live domain, or explains why it isn't visible there yet.
 * Renders nothing until the store has a domain and the product a slug.
 */
export function ViewLiveProductButton({
  storeId,
  product,
}: {
  storeId: string | null | undefined;
  product: LiveProduct | null | undefined;
}) {
  const { url: liveStoreUrl } = useLiveStoreUrl(storeId);

  if (!liveStoreUrl || !product?.slug) return null;

  const notSellableReason =
    product.status !== "active"
      ? product.status === "draft"
        ? "Draft — not published yet."
        : "Archived — not visible to customers."
      : !product.channels?.includes("storefront")
        ? "Hidden from the storefront channel."
        : null;

  if (notSellableReason) {
    return (
      <Tooltip>
        <TooltipTrigger asChild>
          {/* disabled buttons don't fire hover events, so the
            tooltip trigger needs to live on a wrapping span */}
          <span className="inline-block cursor-not-allowed">
            <Button variant="outline" disabled className="pointer-events-none">
              <ExternalLink className="mr-1.5 h-4 w-4" />
              View live product
            </Button>
          </span>
        </TooltipTrigger>
        <TooltipContent>{notSellableReason}</TooltipContent>
      </Tooltip>
    );
  }

  return (
    <Button variant="outline" asChild>
      <a
        href={`${liveStoreUrl}/products/${product.slug}`}
        target="_blank"
        rel="noopener noreferrer"
      >
        <ExternalLink className="mr-1.5 h-4 w-4" />
        View live product
      </a>
    </Button>
  );
}
