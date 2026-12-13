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
  | "follow_ups"
  | "reviews"
  | "bought_by"
  | "deliveries";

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
  /** Sold separately from the plan, as a paid add-on. */
  requiresAddon: boolean;
  /**
   * The plan it needs, when the company is below it (Deliveries needs
   * Growth). Null otherwise. It can't be turned on until they upgrade.
   */
  requiredPlan?: string | null;
  /**
   * False for a paid add-on the company doesn't have, or a plugin its plan
   * doesn't include: it can't be turned on.
   */
  available: boolean;
};
