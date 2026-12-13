import type { IconType } from "react-icons";
import {
  PiBarcode,
  PiStack,
  PiGift,
  PiLink,
  PiMegaphone,
  PiArticle,
  PiNote,
  PiShoppingCartSimple,
  PiKanban,
  PiStar,
  PiUsersThree,
  PiMopedFront,
} from "react-icons/pi";
import type { PluginKey } from "../types/plugin.type";

/**
 * How each plugin shows on the Plugins page: its icon, the group it sits
 * in, and the colour of its tile in the header's icon cluster.
 *
 * Kept out of the registry response: the backend owns what a plugin IS
 * and whether it can be turned off, which is the part that must not
 * drift between clients. An icon and a grouping are presentation.
 *
 * The cards themselves stay neutral and are told apart by group, not
 * colour; the hue only tints the plugin's tile in the header. Four come
 * from the theme's chart tokens, the rest are OKLCH literals spaced
 * around the wheel at the same lightness and chroma, so they read as one
 * family.
 */
export type PluginGroup = "selling" | "marketing" | "stock";

export type PluginDisplay = {
  icon: IconType;
  group: PluginGroup;
  /** CSS colour for the header tile. */
  accent: string;
};

export const PLUGIN_DISPLAY: Record<PluginKey, PluginDisplay> = {
  invoicing: { icon: PiNote, group: "selling", accent: "var(--chart-4)" },
  follow_ups: {
    icon: PiKanban,
    group: "selling",
    accent: "oklch(0.68 0.13 250)",
  },
  payment_links: {
    icon: PiLink,
    group: "selling",
    accent: "var(--chart-2)",
  },
  deliveries: {
    icon: PiMopedFront,
    group: "selling",
    accent: "oklch(0.66 0.14 25)",
  },
  bundles: {
    icon: PiStack,
    group: "selling",
    accent: "oklch(0.68 0.14 300)",
  },
  campaigns: {
    icon: PiMegaphone,
    group: "marketing",
    accent: "oklch(0.70 0.13 95)",
  },
  loyalty: {
    icon: PiGift,
    group: "marketing",
    accent: "oklch(0.72 0.15 340)",
  },
  abandoned_carts: {
    icon: PiShoppingCartSimple,
    group: "marketing",
    accent: "oklch(0.68 0.13 200)",
  },
  reviews: {
    icon: PiStar,
    group: "marketing",
    accent: "oklch(0.72 0.14 60)",
  },
  bought_by: {
    icon: PiUsersThree,
    group: "marketing",
    accent: "oklch(0.70 0.13 150)",
  },
  blog: { icon: PiArticle, group: "marketing", accent: "var(--chart-3)" },
  barcodes: { icon: PiBarcode, group: "stock", accent: "var(--chart-1)" },
};

/** Group order and headings on the page. */
export const PLUGIN_GROUPS: { key: PluginGroup; label: string }[] = [
  { key: "selling", label: "Selling" },
  { key: "marketing", label: "Marketing" },
  { key: "stock", label: "Stock" },
];
