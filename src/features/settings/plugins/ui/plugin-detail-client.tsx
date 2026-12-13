"use client";

import { useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { PiPuzzlePiece } from "react-icons/pi";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import PageHeader from "@/shared/ui/page-header";
import { BackButton } from "@/shared/ui/back-button";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import Loading from "@/shared/ui/loading";
import { EmptyState } from "@/shared/ui/empty-state";
import { useGetPlugins } from "../hooks/use-plugins";
import { PLUGIN_DISPLAY } from "../config/plugin-display";
import { PLUGIN_DETAILS } from "../config/plugin-details";
import { PLUGIN_SETTINGS } from "../config/plugin-settings";
import { PER_STORE_PLUGINS } from "../config/plugin-stores";
import { PluginSection } from "./plugin-section";
import { PluginStoresSection } from "./plugin-stores-section";
import { DeactivatePluginDialog, PluginLockedDialog } from "./plugin-dialogs";
import { usePluginToggle } from "./use-plugin-toggle";

/**
 * One plugin's page: what it is, what it adds, what it costs, its
 * settings, and what deactivating it does, with Activate or Deactivate
 * in the header.
 */
export function PluginDetailClient({ pluginKey }: { pluginKey: string }) {
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const { data: plugins, isLoading } = useGetPlugins(session, axios);
  const { setActive, pendingKey } = usePluginToggle();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [lockedOpen, setLockedOpen] = useState(false);

  if (isLoading) return <Loading />;

  const plugin = plugins?.find((p) => p.key === pluginKey);
  if (!plugin) {
    return (
      <section className="space-y-6">
        <BackButton href="/plugins" label="Back to plugins" />
        <EmptyState
          icon={<PiPuzzlePiece />}
          title="Plugin not found"
          description="It may have been renamed. Pick it from the list of plugins."
        />
      </section>
    );
  }

  const details = PLUGIN_DETAILS[plugin.key];
  const Icon = PLUGIN_DISPLAY[plugin.key]?.icon ?? PiPuzzlePiece;
  const Settings = PLUGIN_SETTINGS[plugin.key];
  const pending = pendingKey === plugin.key;
  const needsAddon = plugin.requiresAddon && !plugin.available;
  const needsPlan = !!plugin.requiredPlan && !plugin.available;
  const inUse = plugin.enabled && !plugin.canDisable;

  const action = needsPlan ? (
    <Button size="sm" asChild>
      <Link href="/billing/plans">Upgrade to {plugin.requiredPlan}</Link>
    </Button>
  ) : needsAddon ? (
    <Button variant="clean" size="sm" onClick={() => setLockedOpen(true)}>
      Paid add-on
    </Button>
  ) : plugin.enabled ? (
    <Button
      variant="clean"
      size="sm"
      disabled={pending}
      onClick={() => (inUse ? setLockedOpen(true) : setConfirmOpen(true))}
    >
      {pending ? "Deactivating…" : "Deactivate"}
    </Button>
  ) : (
    <Button
      size="sm"
      disabled={pending}
      onClick={() => setActive(plugin, true)}
    >
      {pending ? "Activating…" : "Activate"}
    </Button>
  );

  return (
    <section className="space-y-6">
      <BackButton href="/plugins" label="Back to plugins" />

      <PageHeader
        title={plugin.label}
        icon={<Icon aria-hidden />}
        titleAddon={
          plugin.enabled ? (
            <Badge variant="success">Active</Badge>
          ) : (
            <Badge variant="muted">Inactive</Badge>
          )
        }
      >
        {plugin.enabled && details?.open && (
          <Button variant="clean" size="sm" asChild>
            <Link href={details.open.href}>{details.open.label}</Link>
          </Button>
        )}
        {action}
      </PageHeader>

      <div className="max-w-3xl divide-y border-t">
        <PluginSection title="About">
          <div className="space-y-3 text-sm leading-relaxed text-foreground/90">
            {(details?.about ?? [plugin.description]).map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>
        </PluginSection>

        {details?.adds?.length ? (
          <PluginSection title="What it adds">
            <ul className="list-disc space-y-1.5 pl-5 text-sm text-foreground/90 marker:text-muted-foreground">
              {details.adds.map((a) => (
                <li key={a}>{a}</li>
              ))}
            </ul>
          </PluginSection>
        ) : null}

        {needsPlan ? (
          <PluginSection title="Plan">
            <p className="text-sm text-foreground/90">
              Needs the {plugin.requiredPlan} plan or higher. Upgrade, then
              activate it here.
            </p>
          </PluginSection>
        ) : null}

        {details?.cost ? (
          <PluginSection title="Cost">
            <p className="text-sm text-foreground/90">{details.cost}</p>
          </PluginSection>
        ) : null}

        {PER_STORE_PLUGINS.has(plugin.key) ? (
          <PluginStoresSection plugin={plugin} />
        ) : null}

        {Settings ? (
          <PluginSection id="settings" title="Settings">
            {plugin.enabled ? (
              <Settings />
            ) : (
              <p className="text-sm text-muted-foreground">
                Activate {plugin.label} to change its settings.
              </p>
            )}
          </PluginSection>
        ) : null}

        <PluginSection title="Deactivating">
          <p className="text-sm leading-relaxed text-foreground/90">
            {details?.whenOff ? `${details.whenOff} ` : ""}
            Nothing is deleted: activate it again and everything is back.
          </p>
          {inUse && plugin.inUseReason ? (
            <p className="text-sm text-muted-foreground">
              It can&apos;t be deactivated right now. {plugin.inUseReason}
            </p>
          ) : null}
        </PluginSection>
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
    </section>
  );
}
