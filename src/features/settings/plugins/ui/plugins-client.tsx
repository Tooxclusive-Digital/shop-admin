"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { DataTable } from "@/shared/ui/data-table";
import { FilterChips, type FilterChip } from "@/shared/ui/filter-chips";
import PageHeader from "@/shared/ui/page-header";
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
  const router = useRouter();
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
    <div>
      <PageHeader title="Plugins" />

      <DataTable
        columns={pluginColumns}
        data={rows}
        isLoading={isLoading}
        filterKey="label"
        filterPlaceholder="Search plugins..."
        disableRowSelection
        mobileRow={PluginsMobileRow}
        onRowClick={(p) => router.push(`/plugins/${p.key}`)}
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
