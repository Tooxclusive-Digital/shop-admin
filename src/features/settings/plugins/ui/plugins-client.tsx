"use client";

import { useState } from "react";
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
 * First sentence, and the rest.
 *
 * The registry descriptions are full paragraphs — there is no second
 * "Learn more" page behind a card, so the fuller copy has to live
 * somewhere. But eight full paragraphs on screen at once read as a wall
 * of text before anyone has decided which plugin they care about. This
 * keeps the card to one scannable line and puts the rest behind a
 * toggle, so a merchant chooses to read more rather than having to.
 *
 * Split on ". " rather than a sentence-parsing library: registry copy
 * is written prose, not user input, so a naive split is fine and a
 * dependency is not needed for one page.
 */
function splitDescription(description: string): {
  lead: string;
  rest: string | null;
} {
  const splitAt = description.indexOf(". ");
  if (splitAt === -1) return { lead: description, rest: null };
  return {
    lead: description.slice(0, splitAt + 1),
    rest: description.slice(splitAt + 2),
  };
}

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
  const { lead, rest } = splitDescription(plugin.description);
  const [expanded, setExpanded] = useState(false);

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
      {/* Icon and title share the band, not icon above / title below in
          the white body — the icon IS the plugin's identity, so it reads
          as a label for the name beside it rather than as decoration
          sitting apart from what it is labelling. */}
      <div
        className="relative flex items-center justify-between gap-3 px-5 py-4"
        style={{
          // Same hue on and off, just darker further toward black when
          // off — desaturating to a shared grey erased the whole reason
          // for colour-coding by category in the first place, which was
          // to tell the cards apart at a glance.
          background: `color-mix(in oklch, ${display.accent} ${
            plugin.enabled ? "78%" : "45%"
          }, black)`,
        }}
      >
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-white/15 text-white transition-colors">
            <Icon className="size-5" aria-hidden />
          </span>
          <h3 className="flex items-center gap-1.5 truncate text-base font-semibold text-white">
            {plugin.label}
            {locked ? (
              <Lock className="size-3 shrink-0 text-white/60" aria-hidden />
            ) : null}
          </h3>
        </div>

        <Switch
          checked={plugin.enabled}
          disabled={isPending || locked}
          onCheckedChange={onToggle}
          aria-label={`Turn ${plugin.label} ${plugin.enabled ? "off" : "on"}`}
          // The default unchecked track is light grey, built for a
          // white card — invisible against this dark band. Overridden
          // for this one instance rather than in the shared component.
          className="shrink-0 data-[state=unchecked]:bg-white/25"
        />
      </div>

      <div className="flex flex-1 flex-col gap-2 p-5">
        <p className="text-sm leading-relaxed text-foreground/80">{lead}</p>

        {rest ? (
          <>
            {expanded ? (
              <p className="text-sm leading-relaxed text-muted-foreground">
                {rest}
              </p>
            ) : null}
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              className="w-fit text-sm font-medium text-primary hover:underline"
            >
              {expanded ? "Show less" : "Show more"}
            </button>
          </>
        ) : null}

        {/* Why the switch is disabled, in place rather than only in a
            tooltip — a merchant on a touch screen has no hover. */}
        {locked && plugin.inUseReason ? (
          <p className="mt-auto rounded-md bg-muted px-3 py-2 text-sm text-muted-foreground">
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
    // Solid, matching the cards below rather than a white panel with
    // soft blurred colour bled in from the corners — that read as the
    // same washed-out look as the cards' first pass. The app's own
    // primary rather than a neutral: this is chrome for the whole
    // page, not one plugin among the eight below, and primary is what
    // says "this app" everywhere else in the admin.
    <div className="relative overflow-hidden rounded-2xl bg-primary p-6 sm:p-8">
      <div className="relative flex flex-col gap-5 sm:flex-row sm:items-start">
        <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-white/15 text-white">
          <PiPuzzlePiece className="size-7" aria-hidden />
        </span>

        <div className="space-y-3">
          <div className="space-y-1">
            <h1 className="text-3xl font-semibold tracking-tight text-white">
              Plugins
            </h1>
            <p className="text-base font-medium text-white/70">
              Your shop, only the parts you need.
            </p>
          </div>

          <p className="max-w-2xl text-base leading-relaxed text-white/80">
            Every business runs differently. A salon never prints a
            barcode; a warehouse never writes a blog post. Rather than
            show you all of it and leave you to work out what to ignore,
            everything starts off — switch on what you use and it appears
            across your admin, ready to go.
          </p>

          <p className="max-w-2xl text-base leading-relaxed text-white/80">
            <span className="font-medium text-white">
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
