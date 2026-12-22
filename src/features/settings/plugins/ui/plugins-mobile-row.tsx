"use client";

import Link from "next/link";
import type { DataTableMobileRowProps } from "@/shared/ui/data-table";
import { Badge } from "@/shared/ui/badge";
import { MobileListRow } from "@/shared/ui/mobile-list-row";
import type { PluginRow } from "../types/plugin.type";
import { PluginIcon, pluginBlurb, pluginMeta } from "./plugin-columns";
import { PluginRowActions } from "./plugin-row-actions";

export function PluginsMobileRow({
  row,
  onRowClick,
}: DataTableMobileRowProps<PluginRow>) {
  const p = row.original;
  return (
    <MobileListRow
      onClick={onRowClick && (() => onRowClick(p))}
      media={<PluginIcon plugin={p} />}
      title={<Link href={`/plugins/${p.key}`}>{p.label}</Link>}
      lines={[pluginMeta(p)]}
      status={
        <Badge variant={p.enabled ? "success" : "muted"}>
          {p.enabled ? "Active" : "Inactive"}
        </Badge>
      }
      footer={
        <div className="space-y-2.5">
          <p className="text-[13px] text-muted-foreground">{pluginBlurb(p)}</p>
          <PluginRowActions plugin={p} />
        </div>
      }
    />
  );
}
