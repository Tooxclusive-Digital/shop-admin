"use client";

import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { useLiveStoreUrl } from "./use-live-store-url";

/**
 * The full address of a picture saved in the shop's settings. A theme's own
 * pictures are saved without the domain ("/images/…"), which here would
 * point at the admin. Empty while the shop has no domain to load it from.
 */
export function useShopPicture() {
  const { activeStoreId } = useStoreScope();
  const { url } = useLiveStoreUrl(activeStoreId);
  return (src?: string) => {
    if (!src) return "";
    if (!src.startsWith("/") || src.startsWith("//")) return src;
    return url ? `${url}${src}` : "";
  };
}
