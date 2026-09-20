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
 * Colours come from the theme's chart tokens rather than raw hex, so
 * they follow light and dark mode and stay in the palette the rest of
 * the admin draws from. Each is chosen for what the feature is about —
 * money in, money out, reaching customers — not to make a rainbow: a
 * merchant scanning this page should be able to tell the payment ones
 * from the marketing ones without reading.
 */
export type PluginDisplay = {
  icon: IconType;
  /** CSS colour, resolved from a theme token. */
  accent: string;
};

export const PLUGIN_DISPLAY: Record<PluginKey, PluginDisplay> = {
  // Stock and catalogue — the primary blue, the app's own colour.
  barcodes: { icon: PiBarcode, accent: "var(--chart-1)" },
  bundles: { icon: PiStack, accent: "var(--chart-1)" },

  // Money coming in — green, the same one the charts use for revenue.
  payment_links: { icon: PiLink, accent: "var(--chart-4)" },
  invoicing: { icon: PiNote, accent: "var(--chart-4)" },

  // Reaching customers — amber, warmer and clearly not a money figure.
  campaigns: { icon: PiMegaphone, accent: "var(--chart-2)" },
  loyalty: { icon: PiGift, accent: "var(--chart-2)" },
  abandoned_carts: { icon: PiShoppingCartSimple, accent: "var(--chart-2)" },

  // Storefront content — mint, distinct from both.
  blog: { icon: PiArticle, accent: "var(--chart-3)" },
};
