"use client";

import { useState } from "react";
import { useSession } from "next-auth/react";
import { toast } from "sonner";
import { Lock } from "lucide-react";
import { PiPuzzlePiece } from "react-icons/pi";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { Switch } from "@/shared/ui/switch";
import { Skeleton } from "@/shared/ui/skeleton";
import Modal from "@/shared/ui/modal";
import { SettingsHero, type HeroIconSpec } from "@/shared/ui/settings-hero";
import { getApiErrorMessage } from "@/shared/lib/get-api-error-message";
import {
  FeatureCard,
  FeatureCardDescription,
  FeatureCardFooter,
  FeatureCardHeader,
  FeatureCardTitle,
} from "@/shared/ui/feature-card";
import { useGetPlugins, useSetPlugin } from "../hooks/use-plugins";
import {
  PLUGIN_DISPLAY,
  PLUGIN_GROUPS,
  type PluginGroup,
} from "../config/plugin-display";
import type { PluginRow } from "../types/plugin.type";

/**
 * First sentence, and the rest.
 *
 * The registry descriptions are full paragraphs, and there is no second
 * "Learn more" page behind a plugin, so the fuller copy has to live
 * somewhere. Eight full paragraphs at once read as a wall of text before
 * anyone has decided which plugin they care about, so each row shows one
 * sentence and puts the rest behind "More".
 *
 * Split on ". " rather than a sentence-parsing library: registry copy is
 * written prose, not user input.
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

// Cards run group by group (Selling, Marketing, Stock), registry order
// within each. A key the backend adds before this file knows it goes
// last, under "Other", rather than breaking the page.
const ORDER = Object.keys(PLUGIN_DISPLAY);
type GroupKey = PluginGroup | "other";
const GROUP_ORDER: GroupKey[] = [...PLUGIN_GROUPS.map((g) => g.key), "other"];
const GROUP_LABEL: Record<GroupKey, string> = {
  ...(Object.fromEntries(PLUGIN_GROUPS.map((g) => [g.key, g.label])) as Record<
    PluginGroup,
    string
  >),
  other: "Other",
};
const groupOf = (p: PluginRow): GroupKey =>
  PLUGIN_DISPLAY[p.key]?.group ?? "other";
const byGroupThenRegistry = (a: PluginRow, b: PluginRow) =>
  GROUP_ORDER.indexOf(groupOf(a)) - GROUP_ORDER.indexOf(groupOf(b)) ||
  ORDER.indexOf(a.key) - ORDER.indexOf(b.key);

/**
 * One plugin as a card: an icon, its name and what it's for, a sentence
 * about it, and its switch.
 *
 * The shared FeatureCard, as on Integrations and Payment methods. It used
 * to carry a dark band in the plugin's own colour (eight hues across the
 * grid), a white icon in a tinted circle, and a lift on hover. The only
 * colour left is the icon turning brand blue when the plugin is on.
 *
 * Turning something ON is always safe. Turning it OFF is refused while a
 * customer still depends on it: a barcode on a shelf, points someone
 * earned, a payment link already sent. The server is the authority on
 * that; this page reads the same counts so a locked switch can explain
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
  const Icon = PLUGIN_DISPLAY[plugin.key]?.icon ?? PiPuzzlePiece;
  // A paid add-on the company doesn't have can't be turned on; one in use
  // can't be turned off. Either way the switch explains itself instead.
  const needsAddon = plugin.requiresAddon && !plugin.available;
  const inUse = plugin.enabled && !plugin.canDisable;
  const locked = needsAddon || inUse;
  const { lead, rest } = splitDescription(plugin.description);
  const [expanded, setExpanded] = useState(false);
  const [reasonOpen, setReasonOpen] = useState(false);

  // A disabled Switch eats its own pointer events, so a click aimed at a
  // locked toggle would otherwise do nothing at all rather than explain
  // why. A <span> catches it instead of a <button>: Switch renders its own
  // <button>, and a button inside a button is invalid HTML.
  const control = locked ? (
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
      aria-label={
        needsAddon
          ? `${plugin.label} is a paid add-on`
          : `Why ${plugin.label} can't be turned off`
      }
      className="cursor-pointer"
    >
      <Switch
        checked={plugin.enabled}
        disabled
        className="pointer-events-none"
      />
    </span>
  ) : (
    <Switch
      checked={plugin.enabled}
      disabled={isPending}
      onCheckedChange={onToggle}
      aria-label={`Turn ${plugin.label} ${plugin.enabled ? "off" : "on"}`}
    />
  );

  return (
    <FeatureCard>
      <FeatureCardHeader
        icon={<Icon aria-hidden />}
        iconClassName={plugin.enabled ? "text-primary" : undefined}
        action={control}
      />
      <FeatureCardTitle subtitle={GROUP_LABEL[groupOf(plugin)]}>
        {plugin.label}
      </FeatureCardTitle>
      <FeatureCardDescription>
        {lead}
        {rest && expanded ? <> {rest}</> : null}
        {rest ? (
          <>
            {" "}
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              aria-expanded={expanded}
              className="cursor-pointer rounded text-sm font-medium text-foreground underline-offset-2 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              {expanded ? "Less" : "More"}
            </button>
          </>
        ) : null}
      </FeatureCardDescription>

      {locked ? (
        <FeatureCardFooter>
          <button
            type="button"
            onClick={() => setReasonOpen(true)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded text-xs text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          >
            <Lock className="size-3" aria-hidden />
            {needsAddon ? "Paid add-on" : "In use, so it can't be turned off"}
          </button>
        </FeatureCardFooter>
      ) : null}

      {locked ? (
        // No onConfirm: this is "here's why", not a decision to make.
        <Modal
          isOpen={reasonOpen}
          onClose={() => setReasonOpen(false)}
          title={
            needsAddon
              ? `${plugin.label} is a paid add-on`
              : `${plugin.label} can't be turned off`
          }
          cancelText="Got it"
        >
          <p className="text-sm leading-relaxed text-muted-foreground">
            {needsAddon
              ? `${plugin.label} is billed separately from your plan. Contact SalesCenta to add it to your account, and you can turn it on here once it's added.`
              : (plugin.inUseReason ?? "In use — cannot be turned off.")}
          </p>
        </Modal>
      ) : null}
    </FeatureCard>
  );
}

/**
 * Why this page exists, before the grid of switches.
 *
 * A merchant arriving here has just noticed their admin is smaller than
 * they expected, and the question in their head is "where did everything
 * go" — not "which of these eight do I want". This answers the first, and
 * says the part that makes the switches safe to touch: nothing here is a
 * purchase, and turning something on is never destructive.
 */
// The cluster's own arrangement, kept from the original header.
const HERO_ORDER: PluginRow["key"][] = [
  "invoicing",
  "barcodes",
  "loyalty",
  "bundles",
  "payment_links",
  "campaigns",
  "blog",
  "abandoned_carts",
];

function PluginsHero({ plugins }: { plugins: PluginRow[] }) {
  const icons: HeroIconSpec[] = HERO_ORDER.map((key) => {
    const display = PLUGIN_DISPLAY[key];
    return {
      key,
      icon: display.icon,
      accent: display.accent,
      active: plugins.find((p) => p.key === key)?.enabled ?? false,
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

/**
 * Turn plugins on and off.
 *
 * Everything starts off: a shop selling handmade goods never prints a
 * barcode, a consultant taking appointments never sends a campaign, and
 * showing all of it to everyone made the product feel like homework on
 * signup.
 */
export function PluginsClient() {
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const { data: plugins, isLoading } = useGetPlugins(session, axios);
  const {
    mutate: setPlugin,
    isPending,
    variables,
  } = useSetPlugin(session, axios);

  const toggle = (plugin: PluginRow, enabled: boolean) =>
    setPlugin(
      { key: plugin.key, enabled },
      {
        onSuccess: () =>
          toast.success(`${plugin.label} turned ${enabled ? "on" : "off"}`),
        // The server refuses a disable whose usage changed since this
        // page loaded, and its message names what is in the way — show
        // that rather than a generic one.
        onError: (err) =>
          toast.error(
            getApiErrorMessage(err) ??
              `Could not turn ${plugin.label} ${enabled ? "on" : "off"}`,
          ),
      },
    );

  return (
    <div className="space-y-6">
      <PluginsHero plugins={plugins ?? []} />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {isLoading
          ? Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-52 w-full rounded-xl" />
            ))
          : [...(plugins ?? [])].sort(byGroupThenRegistry).map((plugin) => (
              <PluginCard
                key={plugin.key}
                plugin={plugin}
                // Only the card being changed goes pending, not all of
                // them — a page-wide freeze on one toggle feels broken.
                isPending={isPending && variables?.key === plugin.key}
                onToggle={(enabled) => toggle(plugin, enabled)}
              />
            ))}
      </div>
    </div>
  );
}
