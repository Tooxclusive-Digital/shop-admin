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
} from "react-icons/pi";
import type { PluginKey } from "../types/plugin.type";

/**
 * How each plugin shows on the Plugins page: its icon, and the group it
 * sits in.
 *
 * Kept out of the registry response: the backend owns what a plugin IS
 * and whether it can be turned off, which is the part that must not
 * drift between clients. An icon and a grouping are presentation.
 *
 * Plugins used to carry a hue each, eight in all, so every card had its
 * own coloured band. They're grouped by what they're for instead, which
 * tells them apart by meaning rather than by colour.
 */
export type PluginGroup = "selling" | "marketing" | "stock";

export type PluginDisplay = {
  icon: IconType;
  group: PluginGroup;
};

export const PLUGIN_DISPLAY: Record<PluginKey, PluginDisplay> = {
  invoicing: { icon: PiNote, group: "selling" },
  payment_links: { icon: PiLink, group: "selling" },
  bundles: { icon: PiStack, group: "selling" },
  campaigns: { icon: PiMegaphone, group: "marketing" },
  loyalty: { icon: PiGift, group: "marketing" },
  abandoned_carts: { icon: PiShoppingCartSimple, group: "marketing" },
  blog: { icon: PiArticle, group: "marketing" },
  barcodes: { icon: PiBarcode, group: "stock" },
};

/** Group order and headings on the page. */
export const PLUGIN_GROUPS: { key: PluginGroup; label: string }[] = [
  { key: "selling", label: "Selling" },
  { key: "marketing", label: "Marketing" },
  { key: "stock", label: "Stock" },
];
