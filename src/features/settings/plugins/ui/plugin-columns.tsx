"use client";

import Link from "next/link";
import type { ColumnDef } from "@tanstack/react-table";
import { PiPuzzlePiece } from "react-icons/pi";
import { cn } from "@/lib/utils";
import { Badge } from "@/shared/ui/badge";
import { PLUGIN_DISPLAY, PLUGIN_GROUPS } from "../config/plugin-display";
import { PLUGIN_DETAILS } from "../config/plugin-details";
import type { PluginRow } from "../types/plugin.type";
import { PluginRowActions } from "./plugin-row-actions";

const GROUP_LABEL = Object.fromEntries(
  PLUGIN_GROUPS.map((g) => [g.key, g.label]),
) as Record<string, string>;

/** The plugin's icon: brand blue while it's active. */
export function PluginIcon({
  plugin,
  className,
}: {
  plugin: PluginRow;
  className?: string;
}) {
  const Icon = PLUGIN_DISPLAY[plugin.key]?.icon ?? PiPuzzlePiece;
  return (
    <span
      className={cn(
        "flex size-10 shrink-0 items-center justify-center rounded-lg border text-muted-foreground [&_svg]:size-5",
        plugin.enabled && "text-primary",
        className,
      )}
    >
      <Icon aria-hidden />
    </span>
  );
}

/**
 * Group, and what it costs if anything: "Marketing · Uses credits", or
 * the plan it needs: "Selling · Growth plan".
 */
export function pluginMeta(plugin: PluginRow) {
  const group = GROUP_LABEL[PLUGIN_DISPLAY[plugin.key]?.group ?? ""] ?? "Other";
  const extra = plugin.requiresAddon
    ? "Paid add-on"
    : plugin.requiredPlan && !plugin.available
      ? `${plugin.requiredPlan} plan`
      : PLUGIN_DETAILS[plugin.key]?.cost
        ? "Uses credits"
        : null;
  return [group, extra].filter(Boolean).join(" · ");
}

export function pluginBlurb(plugin: PluginRow) {
  return PLUGIN_DETAILS[plugin.key]?.about[0] ?? plugin.description;
}

export const pluginColumns: ColumnDef<PluginRow>[] = [
  {
    accessorKey: "label",
    header: "Plugin",
    cell: ({ row }) => {
      const p = row.original;
      return (
        <div className="flex min-w-56 items-start gap-3 py-1">
          <PluginIcon plugin={p} />
          <div className="min-w-0 space-y-1">
            <Link
              href={`/plugins/${p.key}`}
              className="font-medium text-foreground hover:underline"
            >
              {p.label}
            </Link>
            <PluginRowActions plugin={p} />
          </div>
        </div>
      );
    },
  },
  {
    id: "description",
    header: "Description",
    cell: ({ row }) => {
      const p = row.original;
      return (
        <div className="max-w-2xl space-y-1 py-1 whitespace-normal">
          <p className="text-sm text-foreground">{pluginBlurb(p)}</p>
          <p className="text-xs text-muted-foreground">{pluginMeta(p)}</p>
        </div>
      );
    },
  },
  {
    id: "status",
    header: "Status",
    cell: ({ row }) =>
      row.original.enabled ? (
        <Badge variant="success">Active</Badge>
      ) : (
        <Badge variant="muted">Inactive</Badge>
      ),
  },
];
