"use client";

import { useState } from "react";
import { useSession } from "next-auth/react";
import { toast } from "sonner";
import { Lock } from "lucide-react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { Switch } from "@/shared/ui/switch";
import { Skeleton } from "@/shared/ui/skeleton";
import Modal from "@/shared/ui/modal";
import { SettingsHero, type HeroIconSpec } from "@/shared/ui/settings-hero";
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
  // Why the switch can't be turned off used to sit permanently in the
  // card body — every locked card carrying its own paragraph made an
  // already-busy grid heavier still, for a fact most people only need
  // once, at the moment they try the switch and find it won't move. A
  // modal keeps the card to the same shape as an unlocked one and
  // answers the question only when it's actually asked.
  const [reasonOpen, setReasonOpen] = useState(false);

  return (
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
              <button
                type="button"
                onClick={() => setReasonOpen(true)}
                aria-label={`Why ${plugin.label} can't be turned off`}
                className="shrink-0 cursor-pointer text-white/60 hover:text-white"
              >
                <Lock className="size-3" aria-hidden />
              </button>
            ) : null}
          </h3>
        </div>

        {/* A disabled Switch eats its own pointer events, so a click
            aimed at the greyed-out toggle would otherwise do nothing at
            all rather than explain why. A <span> wrapper catches that
            click instead of a <button> — Switch renders its own
            role="switch" <button> internally, and nesting a button
            inside a button is invalid HTML that React (correctly)
            errors on. The span is still keyboard/AT reachable via
            aria-label + role="button" so the affordance isn't lost. */}
        {locked ? (
          <span
            role="button"
            tabIndex={0}
            onClick={() => setReasonOpen(true)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                setReasonOpen(true);
              }
            }}
            aria-label={`Why ${plugin.label} can't be turned off`}
            className="shrink-0 cursor-pointer"
          >
            <Switch
              checked={plugin.enabled}
              disabled
              className="pointer-events-none shrink-0 data-[state=unchecked]:bg-white/25"
            />
          </span>
        ) : (
          <Switch
            checked={plugin.enabled}
            disabled={isPending}
            onCheckedChange={onToggle}
            aria-label={`Turn ${plugin.label} ${plugin.enabled ? "off" : "on"}`}
            // The default unchecked track is light grey, built for a
            // white card — invisible against this dark band. Overridden
            // for this one instance rather than in the shared component.
            className="shrink-0 data-[state=unchecked]:bg-white/25"
          />
        )}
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
      </div>

      {locked ? (
        // No onConfirm: this is "here's why", not a decision to make.
        // The shared Modal always renders a Cancel button in its
        // footer, which reads oddly alone here ("Cancel" cancels
        // what?) but matching the app's one modal component beats
        // adding a second, bespoke one for a single paragraph of text.
        <Modal
          isOpen={reasonOpen}
          onClose={() => setReasonOpen(false)}
          title={`${plugin.label} can't be turned off`}
          cancelText="Got it"
        >
          <p className="flex items-start gap-2 text-sm leading-relaxed text-muted-foreground">
            <Lock
              className="mt-0.5 size-4 shrink-0 text-muted-foreground"
              aria-hidden
            />
            {plugin.inUseReason ?? "In use — cannot be turned off."}
          </p>
        </Modal>
      ) : null}
    </div>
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
function PluginsHero({ plugins }: { plugins: PluginRow[] }) {
  const PLUGIN_ICON_ORDER = [
    "invoicing",
    "barcodes",
    "loyalty",
    "bundles",
    "payment_links",
    "campaigns",
    "blog",
    "abandoned_carts",
  ] as const;

  const icons: HeroIconSpec[] = PLUGIN_ICON_ORDER.map((key) => {
    const display = PLUGIN_DISPLAY[key];
    const plugin = plugins.find((p) => p.key === key);
    return {
      key,
      icon: display.icon,
      accent: display.accent,
      active: plugin?.enabled ?? false,
    };
  });

  return (
    <SettingsHero
      title="Plugins"
      tagline="Your shop, only the parts you need."
      icons={icons}
    >
      <p className="text-base leading-relaxed text-foreground/80">
        Every plugin starts off, so your admin only shows what you actually use
        — switch one on and it appears in your sidebar. Turning one off is only
        blocked while a customer still depends on it.
      </p>
    </SettingsHero>
  );
}

export function PluginsClient() {
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const { data: plugins, isLoading } = useGetPlugins(session, axios);
  const {
    mutate: setPlugin,
    isPending,
    variables,
  } = useSetPlugin(session, axios);

  return (
    <div className="space-y-6">
      {/* No PageHeader: the hero carries the title, and a heading above
          it would say "Plugins" twice. */}
      <PluginsHero plugins={plugins ?? []} />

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
