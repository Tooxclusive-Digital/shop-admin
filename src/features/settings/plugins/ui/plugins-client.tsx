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
import PageHeader from "@/shared/ui/page-header";
import { getApiErrorMessage } from "@/shared/lib/get-api-error-message";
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

// Registry order within a group; a key the backend adds before this
// file knows it lands in "Other" at the end rather than breaking the page.
const ORDER = Object.keys(PLUGIN_DISPLAY);
type GroupKey = PluginGroup | "other";
const groupOf = (p: PluginRow): GroupKey =>
  PLUGIN_DISPLAY[p.key]?.group ?? "other";

/**
 * One plugin: its icon, name, a sentence about it, and its switch.
 *
 * Turning something ON is always safe. Turning it OFF is refused while a
 * customer still depends on it: a barcode on a shelf, points someone
 * earned, a payment link already sent. The server is the authority on
 * that; this page reads the same counts so a locked switch can explain
 * itself before it is touched rather than failing after.
 */
function PluginItem({
  plugin,
  onToggle,
  isPending,
}: {
  plugin: PluginRow;
  onToggle: (enabled: boolean) => void;
  isPending: boolean;
}) {
  const Icon = PLUGIN_DISPLAY[plugin.key]?.icon ?? PiPuzzlePiece;
  const locked = plugin.enabled && !plugin.canDisable;
  const { lead, rest } = splitDescription(plugin.description);
  const [expanded, setExpanded] = useState(false);
  const [reasonOpen, setReasonOpen] = useState(false);

  return (
    <li className="flex items-start gap-4 py-4">
      <Icon
        className="mt-0.5 size-5 shrink-0 text-muted-foreground"
        aria-hidden
      />

      <div className="min-w-0 flex-1">
        <h3 className="text-[15px] font-medium text-foreground">
          {plugin.label}
        </h3>
        <p className="mt-0.5 text-sm leading-relaxed text-muted-foreground">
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
        </p>
        {locked ? (
          <button
            type="button"
            onClick={() => setReasonOpen(true)}
            className="mt-2 inline-flex cursor-pointer items-center gap-1.5 rounded text-xs text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          >
            <Lock className="size-3" aria-hidden />
            In use, so it can&apos;t be turned off
          </button>
        ) : null}
      </div>

      {/* A disabled Switch eats its own pointer events, so a click aimed
          at a locked toggle would otherwise do nothing at all rather
          than explain why. A <span> catches it instead of a <button>:
          Switch renders its own <button>, and a button inside a button
          is invalid HTML. */}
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
          className="mt-0.5 shrink-0 cursor-pointer"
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
          className="mt-0.5 shrink-0"
        />
      )}

      {locked ? (
        // No onConfirm: this is "here's why", not a decision to make.
        <Modal
          isOpen={reasonOpen}
          onClose={() => setReasonOpen(false)}
          title={`${plugin.label} can't be turned off`}
          cancelText="Got it"
        >
          <p className="text-sm leading-relaxed text-muted-foreground">
            {plugin.inUseReason ?? "In use — cannot be turned off."}
          </p>
        </Modal>
      ) : null}
    </li>
  );
}

/**
 * Turn plugins on and off.
 *
 * Everything starts off: a shop selling handmade goods never prints a
 * barcode, a consultant taking appointments never sends a campaign, and
 * showing all of it to everyone made the product feel like homework on
 * signup. The plugins are a plain list grouped by what they're for. It
 * replaced a grid of cards, each with a band in its own colour.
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

  const groups: { key: GroupKey; label: string }[] = [
    ...PLUGIN_GROUPS,
    { key: "other", label: "Other" },
  ];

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
    <div className="max-w-3xl">
      <PageHeader
        title="Plugins"
        description="Every plugin starts off. Switch one on and it appears in your sidebar. Turning one off is only blocked while a customer still depends on it."
      />

      <div className="mt-8 space-y-8">
        {isLoading
          ? Array.from({ length: 2 }).map((_, i) => (
              <div key={i} className="space-y-3">
                <Skeleton className="h-4 w-20" />
                <Skeleton className="h-40 w-full rounded-lg" />
              </div>
            ))
          : groups.map((group) => {
              const rows = (plugins ?? [])
                .filter((p) => groupOf(p) === group.key)
                .sort((a, b) => ORDER.indexOf(a.key) - ORDER.indexOf(b.key));
              if (!rows.length) return null;
              return (
                <section key={group.key}>
                  <h2 className="text-[13px] font-medium text-muted-foreground">
                    {group.label}
                  </h2>
                  <ul className="mt-2 divide-y border-y">
                    {rows.map((plugin) => (
                      <PluginItem
                        key={plugin.key}
                        plugin={plugin}
                        // Only the row being changed goes pending, not all
                        // of them — a page-wide freeze on one toggle feels
                        // broken.
                        isPending={isPending && variables?.key === plugin.key}
                        onToggle={(enabled) => toggle(plugin, enabled)}
                      />
                    ))}
                  </ul>
                </section>
              );
            })}
      </div>
    </div>
  );
}
