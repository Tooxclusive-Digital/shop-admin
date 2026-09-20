import type { PluginKey } from "../types/plugin.type";
import {
  PiBarcode,
  PiStack,
  PiGift,
  PiLink,
  PiMegaphone,
  PiArticle,
  PiNote,
  PiShoppingCartSimple,
} from "react-icons/pi";
import type { IconType } from "react-icons";

/**
 * How each plugin looks on the Features page.
 *
 * Kept out of the registry response: the backend owns what a plugin IS
 * and whether it can be turned off, which is the part that must not
 * drift between clients. An icon and a colour are presentation, and
 * shipping them over the wire would mean a deploy to change a shade.
 *
 * Every plugin gets its OWN hue — no two share one, and none repeats
 * the hero's. The theme's chart tokens only cover four (chart-5 is
 * reserved for error states elsewhere and is not available here), and
 * eight plugins plus the hero need nine, so the rest are literal OKLCH
 * values rather than new design-system tokens: this page is the only
 * consumer, and adding five permanent CSS variables for one grid would
 * be a bigger change than the ask. Each is picked for adequate spacing
 * around the hue wheel from its neighbours and from the four chart
 * colours, at the same lightness/chroma band as chart-3's mint so nine
 * different hues still read as one family rather than a rainbow.
 */
export type PluginDisplay = {
  icon: IconType;
  /** CSS colour. A theme token for the four already in the palette,
   * an OKLCH literal for the rest — see file header. */
  accent: string;
};

export const PLUGIN_DISPLAY: Record<PluginKey, PluginDisplay> = {
  // The four already in the theme.
  barcodes: { icon: PiBarcode, accent: "var(--chart-1)" }, // primary blue
  payment_links: { icon: PiLink, accent: "var(--chart-2)" }, // amber
  blog: { icon: PiArticle, accent: "var(--chart-3)" }, // mint
  invoicing: { icon: PiNote, accent: "var(--chart-4)" }, // green

  // The rest, spaced around the wheel away from those four and from
  // chart-5's reserved red (~29° hue).
  bundles: { icon: PiStack, accent: "oklch(0.68 0.14 300)" }, // violet
  loyalty: { icon: PiGift, accent: "oklch(0.72 0.15 340)" }, // pink
  campaigns: { icon: PiMegaphone, accent: "oklch(0.70 0.13 95)" }, // gold
  abandoned_carts: {
    icon: PiShoppingCartSimple,
    accent: "oklch(0.68 0.13 200)", // teal
  },
};
