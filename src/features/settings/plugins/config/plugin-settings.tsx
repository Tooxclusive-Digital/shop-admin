import type { ComponentType } from "react";
import { ReviewEmailsSetting } from "@/features/products/reviews/ui/review-emails-button";
import type { PluginKey } from "../types/plugin.type";

/**
 * A plugin's own settings, shown on its page once it's active. A plugin
 * with settings, or with stores to choose (PER_STORE_PLUGINS), gets a
 * Settings link in the list as well.
 */
export const PLUGIN_SETTINGS: Partial<Record<PluginKey, ComponentType>> = {
  reviews: ReviewEmailsSetting,
};
