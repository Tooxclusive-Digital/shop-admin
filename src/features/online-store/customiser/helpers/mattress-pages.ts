/* eslint-disable @typescript-eslint/no-explicit-any */
import type { DraftState } from "../types/customiser.type";
import type { ResolvedStorefrontConfig } from "../types/storefront-config.types";
import { deepMerge } from "./helpers";

export type MattressEntry = {
  slug: string;
  page: any;
  /** The long words, kept with the product since before it had this page. */
  sections: any[];
};

/** The mattresses with a page of their own, and what those pages share:
 *  saved, then edited. Empty for a shop that has none. */
export function mattressPagesOf(
  resolved: ResolvedStorefrontConfig,
  draft: DraftState,
): { range: any; mattresses: MattressEntry[] } {
  const product: any = deepMerge(
    (resolved.pages?.product as any) ?? {},
    draft.mattressPages ?? {},
  );
  return {
    range: product.mattresses ?? {},
    mattresses: Object.entries<any>(product.bySlug ?? {})
      .filter(([, entry]) => entry?.mattress)
      .map(([slug, entry]) => ({
        slug,
        page: entry.mattress,
        sections: entry.sections ?? [],
      })),
  };
}

/**
 * Where each of the long words is among a product's sections. The shop
 * finds them the same way (words.ts): by shape, not by place.
 */
export function wordPlaces(sections: any[]) {
  const find = (is: (s: any) => boolean) =>
    sections.findIndex((s) => s?.enabled !== false && is(s));
  const layered = (s: any) => s.layout?.variant === "mattressLayers";
  return {
    layers: find((s) => s.type === "intro" && layered(s) && !!s.steps?.length),
    zones: find((s) => s.type === "intro" && !layered(s) && !!s.steps?.length),
    reasons: find(
      (s) =>
        s.type === "intro" &&
        !s.steps?.length &&
        !!s.body?.some((b: string) => /\s[—–]\s/.test(b)),
    ),
    faq: find((s) => s.type === "faq"),
  };
}
