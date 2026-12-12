"use client";

import Link from "next/link";
import type { DataTableMobileRowProps } from "@/shared/ui/data-table";
import { Badge } from "@/shared/ui/badge";
import type { PluginRow } from "../types/plugin.type";
import { PluginIcon, pluginBlurb, pluginMeta } from "./plugin-columns";
import { PluginRowActions } from "./plugin-row-actions";

export function PluginsMobileRow({ row }: DataTableMobileRowProps<PluginRow>) {
  const p = row.original;
  return (
    <div className="space-y-3 p-4">
      <div className="flex items-start gap-3">
        <PluginIcon plugin={p} />
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <Link
              href={`/plugins/${p.key}`}
              className="font-medium text-foreground"
            >
              {p.label}
            </Link>
            {p.enabled ? (
              <Badge variant="success">Active</Badge>
            ) : (
              <Badge variant="muted">Inactive</Badge>
            )}
          </div>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {pluginMeta(p)}
          </p>
        </div>
      </div>
      <p className="text-sm text-muted-foreground">{pluginBlurb(p)}</p>
      <PluginRowActions plugin={p} />
    </div>
  );
}
