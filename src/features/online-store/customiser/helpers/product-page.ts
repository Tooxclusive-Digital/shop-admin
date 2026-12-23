import type { DraftState } from "../types/customiser.type";
import type {
  ResolvedStorefrontConfig,
  UiProductPage,
} from "../types/storefront-config.types";

/** The product page's own words as they stand: saved, then edited. */
export function productPageOf(
  resolved: ResolvedStorefrontConfig,
  draft: DraftState,
): UiProductPage {
  const saved = resolved.ui?.product?.page;
  const edited = draft.productPage;
  return {
    ...saved,
    ...edited,
    sizeGuide: { ...saved?.sizeGuide, ...edited?.sizeGuide },
  };
}
