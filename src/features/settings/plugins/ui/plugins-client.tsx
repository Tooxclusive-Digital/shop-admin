"use client";

import { useMemo, useState } from "react";
import { useSession } from "next-auth/react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { DataTable } from "@/shared/ui/data-table";
import { FilterChips, type FilterChip } from "@/shared/ui/filter-chips";
import { SettingsHero, type HeroIconSpec } from "@/shared/ui/settings-hero";
import { useGetPlugins } from "../hooks/use-plugins";
import { PLUGIN_DISPLAY, PLUGIN_GROUPS } from "../config/plugin-display";
import type { PluginRow } from "../types/plugin.type";
import { pluginColumns } from "./plugin-columns";
import { PluginsMobileRow } from "./plugins-mobile-row";

type Filter = "all" | "active" | "inactive";

// Rows run group by group (Selling, Marketing, Stock), registry order
// within each. A key the backend adds before this file knows it goes
// last rather than breaking the page.
const ORDER = Object.keys(PLUGIN_DISPLAY);
const GROUP_ORDER = PLUGIN_GROUPS.map((g) => g.key as string);
const groupIndex = (p: PluginRow) => {
  const i = GROUP_ORDER.indexOf(PLUGIN_DISPLAY[p.key]?.group ?? "");
  return i === -1 ? GROUP_ORDER.length : i;
};
const byGroupThenRegistry = (a: PluginRow, b: PluginRow) =>
  groupIndex(a) - groupIndex(b) || ORDER.indexOf(a.key) - ORDER.indexOf(b.key);

/**
 * The header's icon cluster — every plugin, coloured when it's active.
 * Fixed order, so the cluster doesn't reshuffle as plugins change.
 */
const HERO_ORDER: PluginRow["key"][] = [
  "invoicing",
  "barcodes",
  "loyalty",
  "bundles",
  "payment_links",
  "campaigns",
  "reviews",
  "bought_by",
  "blog",
  "abandoned_carts",
];

function PluginsHero({ plugins }: { plugins: PluginRow[] }) {
  const icons: HeroIconSpec[] = HERO_ORDER.map((key) => {
    const display = PLUGIN_DISPLAY[key];
    return {
      key,
      icon: display.icon,
      accent: display.accent,
      active: plugins.find((p) => p.key === key)?.enabled ?? false,
    };
  });

  return (
    <SettingsHero
      title="Plugins"
      tagline="Your shop, only the parts you need."
      icons={icons}
    >
      <p className="text-sm leading-relaxed text-foreground/80">
        Every plugin starts inactive, so your admin only shows what you actually
        use. Activate one and it appears in your sidebar. Deactivate it and it
        goes away, with nothing deleted.
      </p>
    </SettingsHero>
  );
}

/**
 * The plugins, listed the way WordPress lists them: each with its icon,
 * Activate or Deactivate, Settings and View details under its name, and
 * what it does beside. Each has its own page (/plugins/[key]).
 *
 * Everything starts inactive: a shop selling handmade goods never prints
 * a barcode, a consultant taking appointments never sends a campaign,
 * and showing all of it to everyone made the product feel like homework
 * on signup.
 */
export function PluginsClient() {
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const { data: plugins, isLoading } = useGetPlugins(session, axios);
  const [filter, setFilter] = useState<Filter>("all");

  const sorted = useMemo(
    () => [...(plugins ?? [])].sort(byGroupThenRegistry),
    [plugins],
  );
  const active = sorted.filter((p) => p.enabled);
  const inactive = sorted.filter((p) => !p.enabled);
  const rows =
    filter === "active" ? active : filter === "inactive" ? inactive : sorted;

  const chips: FilterChip<Filter>[] = [
    { value: "all", label: "All", count: sorted.length },
    { value: "active", label: "Active", count: active.length },
    { value: "inactive", label: "Inactive", count: inactive.length },
  ];

  return (
    <div className="space-y-6">
      <PluginsHero plugins={plugins ?? []} />

      <DataTable
        columns={pluginColumns}
        data={rows}
        isLoading={isLoading}
        filterKey="label"
        filterPlaceholder="Search plugins..."
        disableRowSelection
        mobileRow={PluginsMobileRow}
        toolbarLeft={
          <FilterChips<Filter>
            value={filter}
            onChange={setFilter}
            chips={chips}
          />
        }
        emptyState={{
          title:
            filter === "active" ? "No active plugins" : "No inactive plugins",
          description:
            filter === "active"
              ? "Activate a plugin and it shows here."
              : "Every plugin is active.",
        }}
      />
    </div>
  );
}
