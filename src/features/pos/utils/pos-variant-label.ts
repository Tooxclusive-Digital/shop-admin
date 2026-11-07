/** Product name alone collides across variants of the same product (e.g.
 * every "Linea Towel Collection" colorway looks identical in the grid) —
 * shown as its own line, with the variant title (e.g. "White/L") as a
 * subtitle underneath rather than appended inline. "Default" is the
 * generic title Drizzle/the variant service falls back to for a
 * single-variant product, and "Default Title" is Shopify's for the same
 * thing on imported products. Neither is worth showing.
 *
 * Shared between the product grid/cart (sales-transaction-client.tsx)
 * and the review sheet (review-order-sheet.tsx) — living in its own
 * module rather than exported from either avoids a circular import
 * between the two.
 */
export function posVariantTitle(v: {
  productName: string | null;
  title: string | null;
}): string {
  return v.productName ?? v.title ?? "Product";
}

export function posVariantSubtitle(v: {
  productName: string | null;
  title: string | null;
}): string | null {
  const variantTitle = v.title?.trim();
  if (
    !variantTitle ||
    ["default", "default title"].includes(variantTitle.toLowerCase()) ||
    variantTitle === v.productName ||
    !v.productName
  ) {
    return null;
  }
  return variantTitle;
}
