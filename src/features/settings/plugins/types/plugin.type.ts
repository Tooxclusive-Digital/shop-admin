// Must match backend's PLUGIN_REGISTRY
// (src/domains/company-settings/plugins.registry.ts).
export type PluginKey =
  | "barcodes"
  | "bundles"
  | "loyalty"
  | "payment_links"
  | "campaigns"
  | "blog"
  | "invoicing"
  | "abandoned_carts"
  // Not in the registry: bookings is a subscription entitlement served by
  // /company-settings/bookings in the same row shape, shown on the same page.
  | "bookings";

export type PluginRow = {
  key: PluginKey;
  label: string;
  description: string;
  enabled: boolean;
  /** How many things would break if this were turned off right now. */
  inUseCount: number;
  canDisable: boolean;
  /** Why it cannot be turned off, phrased for a merchant. Null when it can. */
  inUseReason: string | null;
};
