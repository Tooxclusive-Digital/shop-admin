"use client";

import { useSession } from "next-auth/react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useProductSearch } from "@/shared/hooks/use-product-search";
import { useCategories } from "@/features/products/categories/hooks/use-categories";
import type { StorefrontSectionId } from "../ui/customiser-nav";
import { collectionHref } from "../helpers/nav-items";

const PATHS: Partial<Record<StorefrontSectionId, string>> = {
  homepage: "/",
  shopPage: "/shop",
  services: "/services",
  about: "/about-us",
  contact: "/contact",
};

/** A page of its own; the rest are parts of every page. */
export const isPage = (id: StorefrontSectionId) =>
  id in PATHS || id === "productPage" || id === "categoryPage";

/**
 * Where a page is on the shop. A product or category page needs one to
 * show: null when the shop has none, undefined while that isn't known.
 */
export function useShopPath(
  page: StorefrontSectionId,
  storeId: string,
): string | null | undefined {
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const products = useProductSearch(page === "productPage" ? storeId : null);
  const { categories, isLoading } = useCategories(session, axios, storeId);

  if (page === "productPage") {
    if (products.isLoading) return undefined;
    // One in stock shows its button as shoppers know it.
    const product =
      products.options.find((p) => p.stock > 0) ?? products.options[0];
    return product ? `/products/${product.slug}` : null;
  }
  if (page === "categoryPage") {
    if (isLoading) return undefined;
    const all = categories ?? [];
    const category = all.find(
      (c) => c.isActive && !all.some((x) => x.parentId === c.id),
    );
    return category ? collectionHref(category, all) : null;
  }
  return PATHS[page] ?? "/";
}
