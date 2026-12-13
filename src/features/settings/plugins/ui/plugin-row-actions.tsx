"use client";

import { useState } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { PLUGIN_SETTINGS } from "../config/plugin-settings";
import { PER_STORE_PLUGINS } from "../config/plugin-stores";
import type { PluginRow } from "../types/plugin.type";
import { DeactivatePluginDialog, PluginLockedDialog } from "./plugin-dialogs";
import { usePluginToggle } from "./use-plugin-toggle";

const linkClass =
  "cursor-pointer rounded text-xs font-medium text-primary underline-offset-2 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:cursor-default disabled:text-muted-foreground disabled:no-underline";

/**
 * The links under a plugin's name, as WordPress has them: Activate or
 * Deactivate, Settings (when it has any), and View details.
 */
export function PluginRowActions({ plugin }: { plugin: PluginRow }) {
  const { setActive, pendingKey } = usePluginToggle();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [lockedOpen, setLockedOpen] = useState(false);
  const pending = pendingKey === plugin.key;
  const needsAddon = plugin.requiresAddon && !plugin.available;
  const needsPlan = !!plugin.requiredPlan && !plugin.available;
  const inUse = plugin.enabled && !plugin.canDisable;
  const hasSettings =
    !!PLUGIN_SETTINGS[plugin.key] || PER_STORE_PLUGINS.has(plugin.key);

  const items: React.ReactNode[] = [];

  if (needsPlan) {
    items.push(
      <Link key="plan" href="/billing/plans" className={linkClass}>
        Upgrade to {plugin.requiredPlan}
      </Link>,
    );
  } else if (needsAddon) {
    items.push(
      <button
        key="addon"
        type="button"
        className={linkClass}
        onClick={() => setLockedOpen(true)}
      >
        Paid add-on
      </button>,
    );
  } else if (!plugin.enabled) {
    items.push(
      <button
        key="activate"
        type="button"
        className={linkClass}
        disabled={pending}
        onClick={() => setActive(plugin, true)}
      >
        {pending ? "Activating…" : "Activate"}
      </button>,
    );
  } else {
    items.push(
      <button
        key="deactivate"
        type="button"
        className={cn(linkClass, inUse && "text-muted-foreground")}
        disabled={pending}
        onClick={() => (inUse ? setLockedOpen(true) : setConfirmOpen(true))}
      >
        {pending ? "Deactivating…" : "Deactivate"}
      </button>,
    );
  }

  if (plugin.enabled && hasSettings) {
    items.push(
      <Link
        key="settings"
        href={`/plugins/${plugin.key}#${PLUGIN_SETTINGS[plugin.key] ? "settings" : "stores"}`}
        className={linkClass}
      >
        Settings
      </Link>,
    );
  }

  items.push(
    <Link key="details" href={`/plugins/${plugin.key}`} className={linkClass}>
      View details
    </Link>,
  );

  return (
    <>
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        {items.map((item, i) => (
          <span key={i} className="inline-flex items-center gap-2">
            {i > 0 && (
              <span aria-hidden className="text-xs text-border">
                |
              </span>
            )}
            {item}
          </span>
        ))}
      </div>

      <DeactivatePluginDialog
        plugin={plugin}
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        isPending={pending}
        onConfirm={() => setActive(plugin, false, () => setConfirmOpen(false))}
      />
      <PluginLockedDialog
        plugin={plugin}
        open={lockedOpen}
        onClose={() => setLockedOpen(false)}
      />
    </>
  );
}
