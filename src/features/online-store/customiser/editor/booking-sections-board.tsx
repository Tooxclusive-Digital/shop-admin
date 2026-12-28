/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import * as React from "react";
import Image from "next/image";
import { useSession } from "next-auth/react";
import { ImagePlus, Plus, Trash2, X } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { Textarea } from "@/shared/ui/textarea";
import {
  MediaLibrary,
  type MediaItem,
} from "@/features/content/files/ui/media-library";
import { useBookingsEnabled } from "@/features/subscription/hooks/use-plan-feature";
import { cn } from "@/lib/utils";
import { REVEAL_ON_HOVER } from "@/shared/config/reveal-on-hover";
import { LabeledChoice, LabeledInput, LabeledSwitch } from "../helpers/helpers";
import { useSection, type SaveSections } from "./use-section";

/**
 * The booking themes' homepage sections (Suku, Asiko). Most of
 * what they show is live: services and prices, staff, the address and
 * opening hours all come from Bookings. These panels only hold the words
 * and photos the merchant writes, and each shows only when the theme has
 * that section and the store takes bookings. Edits merge into the section, so anything set by hand
 * that a panel doesn't show is kept.
 */

function SectionPanel({
  title,
  description,
  live,
  enabled,
  onEnabledChange,
  children,
}: {
  title: string;
  description: string;
  /** Where the live part of this section comes from. */
  live?: string;
  enabled: boolean;
  onEnabledChange: (v: boolean) => void;
  children?: React.ReactNode;
}) {
  return (
    <div className="space-y-4">
      <div>
        <div className="text-sm font-semibold">{title}</div>
        <div className="mt-1 text-xs text-muted-foreground">{description}</div>
      </div>
      <div className="space-y-3 rounded-lg border bg-muted/20 p-3.5">
        <LabeledSwitch
          label="Show on homepage"
          description={live}
          checked={enabled}
          onCheckedChange={onEnabledChange}
        />
        {enabled ? children : null}
      </div>
    </div>
  );
}

function IntroPanel({ sections, autosaveSections }: Props) {
  const { section, patch } = useSection(sections, "intro", autosaveSections);
  if (!section) return null;
  const facts: string[] = section.facts ?? [];

  return (
    <SectionPanel
      title="Intro"
      description="A short statement under the hero"
      live="Today's opening hours and your area are added from Bookings."
      enabled={section.enabled !== false}
      onEnabledChange={(v) => patch({ enabled: v }, { debounceMs: 0 })}
    >
      <div className="space-y-1">
        <div className="text-xs font-medium">Statement</div>
        <Textarea
          value={section.text ?? ""}
          rows={3}
          onChange={(e) => patch({ text: e.target.value })}
          placeholder="What makes a visit to you worth it, in a sentence or two."
        />
      </div>
      <LabeledInput
        label="Extra fact"
        hint="One short line beside the hours, e.g. Book online, pay a small deposit."
        value={facts[0] ?? ""}
        onChange={(v) => patch({ facts: v.trim() ? [v] : [] })}
      />
    </SectionPanel>
  );
}

function ServicesMenuPanel({ sections, autosaveSections }: Props) {
  const { section, patch } = useSection(
    sections,
    "servicesMenu",
    autosaveSections,
  );
  if (!section) return null;
  const limit = section.maxPerCategory ? String(section.maxPerCategory) : "all";

  return (
    <SectionPanel
      title="Services menu"
      description="Your services and prices, by category"
      live="Services, prices and durations come from Bookings › Services."
      enabled={section.enabled !== false}
      onEnabledChange={(v) => patch({ enabled: v }, { debounceMs: 0 })}
    >
      <LabeledInput
        label="Title"
        value={section.title ?? ""}
        placeholder="Services"
        onChange={(v) => patch({ title: v })}
      />
      <LabeledChoice
        label="Per category on the homepage"
        hint="Every service is always on the services page."
        value={limit as "3" | "4" | "6" | "all"}
        options={[
          { value: "3", label: "3" },
          { value: "4", label: "4" },
          { value: "6", label: "6" },
          { value: "all", label: "All" },
        ]}
        onChange={(v) =>
          patch(
            { maxPerCategory: v === "all" ? undefined : Number(v) },
            { debounceMs: 0 },
          )
        }
      />
      <LabeledInput
        label="Link text"
        value={section.linkLabel ?? ""}
        placeholder="See every service"
        onChange={(v) =>
          patch({ linkLabel: v, linkHref: section.linkHref || "/services" })
        }
      />
    </SectionPanel>
  );
}

function TeamPanel({ sections, autosaveSections }: Props) {
  const { section, patch } = useSection(sections, "team", autosaveSections);
  if (!section) return null;

  return (
    <SectionPanel
      title="Team"
      description="The people customers can book with"
      live="Staff, roles and photos come from Bookings › Staff. Hidden while only one person takes bookings."
      enabled={section.enabled !== false}
      onEnabledChange={(v) => patch({ enabled: v }, { debounceMs: 0 })}
    >
      <LabeledInput
        label="Title"
        value={section.title ?? ""}
        placeholder="Team"
        onChange={(v) => patch({ title: v })}
      />
    </SectionPanel>
  );
}

const MAX_WORK = 5;

function WorkGalleryPanel({ sections, autosaveSections }: Props) {
  const { data: session } = useSession();
  const [picking, setPicking] = React.useState(false);
  const { section, patch } = useSection(
    sections,
    "workGallery",
    autosaveSections,
  );
  if (!section) return null;
  const items: { src: string; alt?: string }[] = section.items ?? [];

  function addPicked(picked: MediaItem[]) {
    const added = picked
      .map((m) => ({ src: m.url, alt: "" }))
      .filter((m) => m.src);
    patch(
      { items: [...items, ...added].slice(0, MAX_WORK) },
      { debounceMs: 0 },
    );
    setPicking(false);
  }

  return (
    <SectionPanel
      title="Our work"
      description="Up to five photos; the first shows large"
      live={items.length ? undefined : "Shows once you add a photo."}
      enabled={section.enabled !== false}
      onEnabledChange={(v) => patch({ enabled: v }, { debounceMs: 0 })}
    >
      <LabeledInput
        label="Title"
        value={section.title ?? ""}
        placeholder="Our work"
        onChange={(v) => patch({ title: v })}
      />
      <div className="grid grid-cols-5 gap-2">
        {items.map((item, i) => (
          <div
            key={`${item.src}:${i}`}
            className="group relative aspect-square overflow-hidden rounded-md border bg-muted"
          >
            <Image
              src={item.src}
              alt=""
              fill
              sizes="80px"
              className="object-cover"
            />
            <button
              type="button"
              aria-label={`Remove photo ${i + 1}`}
              onClick={() =>
                patch(
                  { items: items.filter((_, j) => j !== i) },
                  { debounceMs: 0 },
                )
              }
              className={cn(
                "absolute top-1 right-1 inline-flex size-6 items-center justify-center rounded-full bg-background/90 text-foreground shadow-sm",
                REVEAL_ON_HOVER,
              )}
            >
              <X className="size-3.5" />
            </button>
          </div>
        ))}
        {items.length < MAX_WORK ? (
          <button
            type="button"
            onClick={() => setPicking(true)}
            className="flex aspect-square items-center justify-center rounded-md border border-dashed text-muted-foreground hover:border-primary hover:text-foreground"
            aria-label="Add photos"
          >
            <ImagePlus className="size-5" />
          </button>
        ) : null}
      </div>
      <LabeledInput
        label="Link text"
        hint="e.g. your Instagram handle"
        value={section.linkLabel ?? ""}
        onChange={(v) => patch({ linkLabel: v })}
      />
      <LabeledInput
        label="Link address"
        value={section.linkHref ?? ""}
        placeholder="https://instagram.com/yourstudio"
        onChange={(v) => patch({ linkHref: v.trim() })}
      />
      <MediaLibrary
        open={picking}
        onClose={() => setPicking(false)}
        onSelect={addPicked}
        multiple
        companyId={session?.user?.companyId ?? ""}
        accept="images"
        session={session}
      />
    </SectionPanel>
  );
}

/** "0803 123 4567" or "+234…" → a wa.me link; empty clears it. */
function whatsappUrl(input: string) {
  let digits = input.replace(/\D/g, "");
  if (!digits) return "";
  if (digits.startsWith("0")) digits = `234${digits.slice(1)}`;
  return `https://wa.me/${digits}`;
}

function VisitPanel({ sections, autosaveSections }: Props) {
  const { data: session } = useSession();
  const [picking, setPicking] = React.useState(false);
  const { section, patch } = useSection(sections, "visit", autosaveSections);
  const [number, setNumber] = React.useState(
    () => section?.whatsappUrl?.replace("https://wa.me/", "") ?? "",
  );
  if (!section) return null;
  const photo: string | undefined = section.image?.src;

  return (
    <SectionPanel
      title="Find us"
      description="Your address, a photo or map, and opening hours"
      live="The address comes from Settings › Bookings; hours from each person's working hours."
      enabled={section.enabled !== false}
      onEnabledChange={(v) => patch({ enabled: v }, { debounceMs: 0 })}
    >
      <LabeledInput
        label="Title"
        value={section.title ?? ""}
        placeholder="Find us"
        onChange={(v) => patch({ title: v })}
      />
      <LabeledInput
        label="WhatsApp number"
        hint="Adds a Message on WhatsApp button. Left empty, it uses your WhatsApp chat number, if you have one."
        value={number}
        placeholder="0803 123 4567"
        onChange={(v) => {
          setNumber(v);
          patch({ whatsappUrl: whatsappUrl(v) });
        }}
      />
      <div className="space-y-1.5">
        <div className="text-xs font-medium">Photo of your place</div>
        {photo ? (
          <div className="group relative aspect-4/3 w-40 overflow-hidden rounded-md border bg-muted">
            <Image
              src={photo}
              alt=""
              fill
              sizes="160px"
              className="object-cover"
            />
            <button
              type="button"
              aria-label="Remove photo"
              onClick={() => patch({ image: undefined }, { debounceMs: 0 })}
              className={cn(
                "absolute top-1 right-1 inline-flex size-6 items-center justify-center rounded-full bg-background/90 text-foreground shadow-sm",
                REVEAL_ON_HOVER,
              )}
            >
              <X className="size-3.5" />
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setPicking(true)}
            className="flex aspect-4/3 w-40 items-center justify-center rounded-md border border-dashed text-muted-foreground hover:border-primary hover:text-foreground"
            aria-label="Add a photo of your place"
          >
            <ImagePlus className="size-5" />
          </button>
        )}
        <div className="text-xs text-muted-foreground">
          Shows instead of the map on the homepage. Your contact page keeps the
          map.
        </div>
      </div>
      <MediaLibrary
        open={picking}
        onClose={() => setPicking(false)}
        onSelect={(picked) => {
          const src = picked[0]?.url;
          if (src) patch({ image: { src, alt: "" } }, { debounceMs: 0 });
          setPicking(false);
        }}
        companyId={session?.user?.companyId ?? ""}
        accept="images"
        session={session}
      />
    </SectionPanel>
  );
}

const MAX_POLICIES = 3;

function PoliciesPanel({ sections, autosaveSections }: Props) {
  const { section, patch } = useSection(sections, "policies", autosaveSections);
  if (!section) return null;
  const items: { title: string; text: string }[] = section.items ?? [];
  const setItems = (next: typeof items, opts?: { debounceMs?: number }) =>
    patch({ items: next }, opts);

  return (
    <SectionPanel
      title="Before you come"
      description="Deposits, changes and lateness, in brief"
      live="Links to your full booking terms."
      enabled={section.enabled !== false}
      onEnabledChange={(v) => patch({ enabled: v }, { debounceMs: 0 })}
    >
      <LabeledInput
        label="Title"
        value={section.title ?? ""}
        placeholder="Before you come"
        onChange={(v) => patch({ title: v })}
      />
      {items.map((item, i) => (
        <div key={i} className="space-y-2 rounded-md border bg-background p-3">
          <div className="flex items-center gap-2">
            <div className="flex-1">
              <LabeledInput
                label={`Point ${i + 1}`}
                value={item.title}
                placeholder="Deposits"
                onChange={(v) =>
                  setItems(
                    items.map((it, j) => (j === i ? { ...it, title: v } : it)),
                  )
                }
              />
            </div>
            <Button
              type="button"
              size="icon"
              variant="ghost"
              className="mt-5 size-8 text-muted-foreground hover:text-destructive"
              aria-label={`Remove point ${i + 1}`}
              onClick={() =>
                setItems(
                  items.filter((_, j) => j !== i),
                  { debounceMs: 0 },
                )
              }
            >
              <Trash2 className="size-4" />
            </Button>
          </div>
          <Textarea
            value={item.text}
            rows={2}
            aria-label={`Point ${i + 1} text`}
            onChange={(e) =>
              setItems(
                items.map((it, j) =>
                  j === i ? { ...it, text: e.target.value } : it,
                ),
              )
            }
          />
        </div>
      ))}
      {items.length < MAX_POLICIES ? (
        <Button
          type="button"
          size="sm"
          variant="secondary"
          onClick={() =>
            setItems([...items, { title: "", text: "" }], { debounceMs: 0 })
          }
        >
          <Plus className="size-4" />
          Add a point
        </Button>
      ) : null}
    </SectionPanel>
  );
}

type Props = { sections: any[]; autosaveSections: SaveSections };

/** The homepage sections only a business that takes bookings uses. */
export const BOOKING_SECTION_TYPES = new Set([
  "intro",
  "servicesMenu",
  "getTheLook",
  "team",
  "workGallery",
  "visit",
  "policies",
]);

export function BookingSectionsBoard(props: Props) {
  // Like the customiser's Services page: nothing booking-led for a
  // store that doesn't take bookings.
  const { bookingsEnabled } = useBookingsEnabled();
  if (!bookingsEnabled) return null;

  return (
    <>
      <IntroPanel {...props} />
      <ServicesMenuPanel {...props} />
      <TeamPanel {...props} />
      <WorkGalleryPanel {...props} />
      <VisitPanel {...props} />
      <PoliciesPanel {...props} />
    </>
  );
}
