"use client";

import { useSession } from "next-auth/react";
import { toast } from "sonner";
import { Lock } from "lucide-react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import PageHeader from "@/shared/ui/page-header";
import { Switch } from "@/shared/ui/switch";
import { Skeleton } from "@/shared/ui/skeleton";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/shared/ui/tooltip";
import { getApiErrorMessage } from "@/shared/lib/get-api-error-message";
import { useGetPlugins, useSetPlugin } from "../hooks/use-plugins";
import { PLUGIN_DISPLAY } from "../config/plugin-display";
import type { PluginRow } from "../types/plugin.type";

/**
 * Turn features on and off.
 *
 * Everything here starts off. A shop selling handmade goods never
 * prints a barcode; a consultant taking appointments never sends a
 * campaign — showing all of it to everyone made the product feel like
 * homework on signup.
 *
 * Turning something ON is always safe. Turning it OFF is refused while
 * a customer still depends on it: a barcode on a shelf, points someone
 * earned, a payment link already sent. The server is the authority on
 * that; this page reads the same counts so the switch can explain
 * itself before it is touched rather than failing after.
 */
function PluginCard({
  plugin,
  onToggle,
  isPending,
}: {
  plugin: PluginRow;
  onToggle: (enabled: boolean) => void;
  isPending: boolean;
}) {
  const display = PLUGIN_DISPLAY[plugin.key];
  const Icon = display.icon;
  const locked = plugin.enabled && !plugin.canDisable;

  const card = (
    <div
      className="group relative flex h-full flex-col gap-4 overflow-hidden rounded-xl border bg-card p-5 transition-colors hover:border-foreground/20"
    >
      {/* A hairline along the top edge rather than a filled card: at
          eight cards, eight filled panels is a lot of colour for a
          settings page, and the line still reads from across the grid. */}
      <span
        aria-hidden
        className={`absolute inset-x-0 top-0 h-1 transition-opacity ${
          plugin.enabled ? "opacity-100" : "opacity-0"
        }`}
        style={{ background: display.accent }}
      />

      <div className="flex items-start justify-between gap-4">
        <span
          className="flex size-11 shrink-0 items-center justify-center rounded-lg transition-colors"
          style={{
            // 12% of the accent: enough to tint the tile, light enough
            // that the icon at full strength still carries the contrast.
            backgroundColor: plugin.enabled
              ? `color-mix(in oklch, ${display.accent} 12%, transparent)`
              : "var(--muted)",
            color: plugin.enabled ? display.accent : "var(--muted-foreground)",
          }}
        >
          <Icon className="size-5" aria-hidden />
        </span>

        <Switch
          checked={plugin.enabled}
          disabled={isPending || locked}
          onCheckedChange={onToggle}
          aria-label={`Turn ${plugin.label} ${plugin.enabled ? "off" : "on"}`}
        />
      </div>

      <div className="space-y-1">
        <h3 className="flex items-center gap-2 text-sm font-semibold">
          {plugin.label}
          {locked ? (
            <Lock className="size-3 text-muted-foreground/60" aria-hidden />
          ) : null}
        </h3>
        <p className="text-xs leading-relaxed text-muted-foreground">
          {plugin.description}
        </p>
      </div>

      {/* Why the switch is disabled, in place rather than only in a
          tooltip — a merchant on a touch screen has no hover. */}
      {locked && plugin.inUseReason ? (
        <p className="mt-auto rounded-md bg-muted px-3 py-2 text-xs text-muted-foreground">
          {plugin.inUseReason}
        </p>
      ) : null}
    </div>
  );

  if (!locked) return card;

  return (
    <Tooltip>
      <TooltipTrigger asChild>{card}</TooltipTrigger>
      <TooltipContent side="top">
        {plugin.inUseReason ?? "In use — cannot be turned off."}
      </TooltipContent>
    </Tooltip>
  );
}

export function PluginsClient() {
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const { data: plugins, isLoading } = useGetPlugins(session, axios);
  const { mutate: setPlugin, isPending, variables } = useSetPlugin(
    session,
    axios,
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Features"
        description="Turn on what your business uses. Everything else stays out of your way."
        tooltip="Turning a feature off hides it everywhere. Anything a customer already depends on has to be cleared first."
      />

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-44 w-full rounded-xl" />
          ))}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {(plugins ?? []).map((plugin) => (
            <PluginCard
              key={plugin.key}
              plugin={plugin}
              // Only the card being changed goes pending, not all of
              // them — a page-wide freeze on one toggle feels broken.
              isPending={isPending && variables?.key === plugin.key}
              onToggle={(enabled) =>
                setPlugin(
                  { key: plugin.key, enabled },
                  {
                    onSuccess: () =>
                      toast.success(
                        `${plugin.label} turned ${enabled ? "on" : "off"}`,
                      ),
                    // The server refuses a disable whose usage changed
                    // since this page loaded, and its message names what
                    // is in the way — show that rather than a generic one.
                    onError: (err) =>
                      toast.error(
                        getApiErrorMessage(err) ??
                          `Could not turn ${plugin.label} ${enabled ? "on" : "off"}`,
                      ),
                  },
                )
              }
            />
          ))}
        </div>
      )}
    </div>
  );
}
