import type { PluginKey } from "../types/plugin.type";

/**
 * Plugins switched on and off store by store as well, on their page: a
 * company with two shops may want reviews on one and not the other. Must
 * match backend's PLUGIN_REGISTRY perStore and storeMinimum
 * (src/domains/company-settings/plugins.registry.ts).
 */
export const PER_STORE_PLUGINS: ReadonlySet<PluginKey> = new Set([
  "reviews",
  "bought_by",
  "deliveries",
]);

/** A number each store picks, with how to say it. */
export const STORE_MINIMUMS: Partial<
  Record<PluginKey, { options: readonly number[]; unit: string }>
> = {
  bought_by: { options: [10, 25, 50, 100], unit: "buyers" },
};

/** Under the Stores heading, per plugin. */
export const STORES_HINT: Partial<Record<PluginKey, string>> = {
  reviews:
    "Stores switched off don't show or take reviews, and their customers aren't emailed for one.",
  bought_by:
    "Where the line shows, and how many customers a product needs first.",
  deliveries:
    "Which stores deliver, and how each one's riders confirm a delivery: a tap, a photo of the order with whoever receives it, or a 4-digit code we email the customer.",
};
