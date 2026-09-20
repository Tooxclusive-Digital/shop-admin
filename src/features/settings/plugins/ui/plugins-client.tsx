"use client";

import { useSession } from "next-auth/react";
import { toast } from "sonner";
import { Lock } from "lucide-react";
import { PiPuzzlePiece } from "react-icons/pi";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { Switch } from "@/shared/ui/switch";
import { Skeleton } from "@/shared/ui/skeleton";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/shared/ui/tooltip";
import { getApiErrorMessage } from "@/shared/lib/get-api-error-message";
import { useGetPlugins, useSetPlugin } from "../hooks/use-plugins";
import { PLUGIN_DISPLAY } from "../config/plugin-display";
import type { PluginRow } from "../types/plugin.type";

/**
 * Turn plugins on and off.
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
    <div className="group flex h-full flex-col overflow-hidden rounded-xl border bg-card transition-all hover:-translate-y-0.5 hover:shadow-md">
      {/* A coloured band, not a tinted card: it gives each plugin a face
          you can pick out of the grid at a glance, while the body stays
          white so eight of them do not fight each other. The band shows
          whether the plugin is on or off by saturation rather than by
          appearing and disappearing — every plugin starts off, and
          hiding the colour then left a new merchant looking at a wall of
          grey on the one page meant to make these look worth having. */}
      {/* Solid, not a gradient over a pale wash: the pale version only
          ever showed on an OFF card (every plugin starts off), and at
          low saturation next to a same-hue icon it read as soft rather
          than as a feature worth having. Both states are now a solid
          dark fill — the plugin's own colour, darkened toward black, on;
          a neutral charcoal off — with a white icon throughout, so the
          band reads with the same weight in either state and only the
          hue carries the "which plugin is this" information. */}
      <div
        className="relative flex h-24 items-center justify-between px-5"
        style={{
          background: plugin.enabled
            ? `color-mix(in oklch, ${display.accent} 78%, black)`
            : "color-mix(in oklch, var(--foreground) 85%, transparent)",
        }}
      >
        <span
          className="flex size-12 items-center justify-center rounded-full bg-white/15 text-white transition-colors"
        >
          <Icon className="size-6" aria-hidden />
        </span>

        <Switch
          checked={plugin.enabled}
          disabled={isPending || locked}
          onCheckedChange={onToggle}
          aria-label={`Turn ${plugin.label} ${plugin.enabled ? "off" : "on"}`}
          // The default unchecked track is light grey, built for a
          // white card — invisible against this dark band. Overridden
          // for this one instance rather than in the shared component.
          className="data-[state=unchecked]:bg-white/25"
        />
      </div>

      <div className="flex flex-1 flex-col gap-2 p-5">
        <h3 className="flex items-center gap-2 text-sm font-semibold">
          {plugin.label}
          {locked ? (
            <Lock className="size-3 text-muted-foreground/60" aria-hidden />
          ) : null}
        </h3>
        <p className="text-xs leading-relaxed text-muted-foreground">
          {plugin.description}
        </p>

        {/* Why the switch is disabled, in place rather than only in a
            tooltip — a merchant on a touch screen has no hover. */}
        {locked && plugin.inUseReason ? (
          <p className="mt-auto rounded-md bg-muted px-3 py-2 text-xs text-muted-foreground">
            {plugin.inUseReason}
          </p>
        ) : null}
      </div>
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

/**
 * Why this page exists, before the grid of switches.
 *
 * A merchant arriving here has just noticed their admin is smaller
 * than they expected, and the question in their head is "where did
 * everything go" — not "which of these eight do I want". The header
 * alone answered the second question. This answers the first, and says
 * the part that makes the switches safe to touch: nothing here is a
 * purchase, and turning something on is never destructive.
 */
function PluginsHero() {
  return (
    <div className="relative overflow-hidden rounded-2xl border bg-card p-6 sm:p-8">
      {/* Two soft washes bled in from the corners rather than a flat
          tint: the page below is a grid of coloured cards, and a hero
          that picked one colour would look like it belonged to that
          plugin. These are the same chart tokens the cards draw from,
          faint enough to read as light rather than as a panel. */}
      <div
        aria-hidden
        className="pointer-events-none absolute -left-24 -top-24 size-72 rounded-full blur-3xl"
        style={{
          background: "color-mix(in oklch, var(--chart-1) 22%, transparent)",
        }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-32 -right-16 size-72 rounded-full blur-3xl"
        style={{
          background: "color-mix(in oklch, var(--chart-2) 18%, transparent)",
        }}
      />

      <div className="relative flex flex-col gap-5 sm:flex-row sm:items-start">
        <span
          className="flex size-14 shrink-0 items-center justify-center rounded-2xl text-white shadow-sm"
          style={{
            background:
              "linear-gradient(135deg, var(--chart-1), color-mix(in oklch, var(--chart-1) 70%, black))",
          }}
        >
          <PiPuzzlePiece className="size-7" aria-hidden />
        </span>

        <div className="space-y-3">
          <div className="space-y-1">
            <h1 className="text-2xl font-semibold tracking-tight">Plugins</h1>
            <p className="text-sm font-medium text-muted-foreground">
              Your shop, only the parts you need.
            </p>
          </div>

          <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">
            Every business runs differently. A salon never prints a
            barcode; a warehouse never writes a blog post. Rather than
            show you all of it and leave you to work out what to ignore,
            everything starts off — switch on what you use and it appears
            across your admin, ready to go.
          </p>

          <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">
            <span className="font-medium text-foreground">
              Nothing here costs extra.
            </span>{" "}
            These are already part of your plan. Turning one on is always
            safe; turning one off is only blocked while a customer still
            depends on it.
          </p>
        </div>
      </div>
    </div>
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
      {/* No PageHeader: the hero carries the title, and a heading above
          it would say "Plugins" twice. */}
      <PluginsHero />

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
