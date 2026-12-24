"use client";

import * as React from "react";
import { useSession } from "next-auth/react";
import { useCategories } from "@/features/products/categories/hooks/use-categories";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import type { DraftState } from "../types/customiser.type";
import type {
  ResolvedStorefrontConfig,
  ShopDepartment,
} from "../types/storefront-config.types";

/** The photos the theme brings, until the merchant picks their own. */
const USUAL: Record<string, string> = {
  sleep: "/images/lsahome/bed/department-sleep.webp",
  bath: "/images/lsahome/bed/department-bath.webp",
  living: "/images/lsahome/bed/department-living.webp",
  "christmas-gift-set": "/images/lsahome/bed/department-gifts.webp",
};

export type Department = {
  slug: string;
  name: string;
  /** The categories in it. */
  holds: string[];
  /** The photo it has until the merchant picks one. */
  photo: string | null;
};

/** What is set for each department: this session's changes over the saved. */
export function departmentSettings(
  resolved: ResolvedStorefrontConfig,
  draft: DraftState,
  slug: string,
): ShopDepartment {
  return {
    ...resolved.pages?.collections?.shop?.departments?.[slug],
    ...draft.shopDepartments?.[slug],
  };
}

/**
 * The categories at the top of the shop, in the order the bed theme's shop
 * page shows them: those that hold others, then the ones that stand alone.
 */
export function useShopDepartments() {
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const { activeStoreId } = useStoreScope();
  const { categories, isLoading } = useCategories(
    session,
    axios,
    activeStoreId,
  );

  const departments = React.useMemo(() => {
    const active = categories.filter((c) => c.isActive);
    const ids = new Set(active.map((c) => c.id));
    const holds = new Set(active.map((c) => c.parentId));
    // The last ones down, as the board lists them.
    const under = (id: string): string[] =>
      active
        .filter((c) => c.parentId === id)
        .flatMap((c) => (holds.has(c.id) ? under(c.id) : [c.name]));
    return active
      .filter((c) => !c.parentId || !ids.has(c.parentId))
      .filter((c) => holds.has(c.id) || !!c.productCount)
      .map((c): Department => ({
        slug: c.slug,
        name: c.name,
        holds: under(c.id),
        photo: USUAL[c.slug] ?? c.imageUrl ?? null,
      }))
      .sort((a, b) => Number(!!b.holds.length) - Number(!!a.holds.length));
  }, [categories]);

  return { departments, isLoading };
}
