/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import * as React from "react";
import { useSession } from "next-auth/react";
import { ChevronDown, ChevronUp, Plus, Trash2 } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { Textarea } from "@/shared/ui/textarea";
import {
  MediaLibrary,
  type MediaItem,
} from "@/features/content/files/ui/media-library";
import { LabeledChoice, LabeledInput, LabeledSwitch } from "../helpers/helpers";

/**
 * Image & text sections (the storefront's featureShowcase): a photo
 * beside a heading, a few paragraphs and an optional button. A store can
 * have several, for its story, a collection, an offer.
 *
 * Edits merge into the section rather than replacing it, so one built by
 * hand keeps the fields this doesn't show (icon bullets, overlay, height).
 */

const TYPE = "featureShowcase";
const MAX_SECTIONS = 4;

type Side = "left" | "right";

/** Merge one level deep for the nested parts this board edits. */
function mergeSection(section: any, changes: any) {
  return {
    ...section,
    ...changes,
    image: { ...section?.image, ...changes?.image },
    content: { ...section?.content, ...changes?.content },
    layout: { ...section?.layout, ...changes?.layout },
  };
}

const toText = (paragraphs?: string[]) => (paragraphs ?? []).join("\n\n");
const toParagraphs = (text: string) =>
  text
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);

/**
 * The paragraphs as one text box. Keeps its own text while typing: built
 * from the saved paragraphs on every keystroke, a blank line would vanish
 * as soon as it was typed and a new paragraph could never be started.
 */
function ParagraphsField({
  paragraphs,
  onChange,
}: {
  paragraphs?: string[];
  onChange: (paragraphs: string[]) => void;
}) {
  const [text, setText] = React.useState(() => toText(paragraphs));
  return (
    <Textarea
      rows={4}
      value={text}
      placeholder="A few lines. Leave a blank line between paragraphs."
      onChange={(e) => {
        setText(e.target.value);
        onChange(toParagraphs(e.target.value));
      }}
    />
  );
}

export function ImageTextBoard({
  sections,
  autosaveSections,
}: {
  sections: any[];
  autosaveSections: (next: any[], opts?: { debounceMs?: number }) => void;
}) {
  const { data: session } = useSession();
  const [pickingFor, setPickingFor] = React.useState<number | null>(null);

  const indexes = sections
    .map((s, i) => (s?.type === TYPE ? i : -1))
    .filter((i) => i >= 0);

  function patch(i: number, changes: any, opts?: { debounceMs?: number }) {
    autosaveSections(
      sections.map((s, j) => (j === i ? mergeSection(s, changes) : s)),
      opts,
    );
  }

  function add() {
    // Hidden until it has an image: the storefront can't draw it without
    // one, and a half-built section shouldn't go live.
    const section = {
      type: TYPE,
      enabled: false,
      image: { src: "", alt: "" },
      content: { title: "Our story", subtitle: "", paragraphs: [] },
      layout: { imagePosition: "left" as Side },
    };
    autosaveSections([...sections, section], { debounceMs: 0 });
  }

  function remove(i: number) {
    autosaveSections(
      sections.filter((_, j) => j !== i),
      { debounceMs: 0 },
    );
  }

  /** Moves the section among all homepage sections, not just these. */
  function move(i: number, dir: -1 | 1) {
    const j = i + dir;
    if (j < 0 || j >= sections.length) return;
    const next = [...sections];
    [next[i], next[j]] = [next[j], next[i]];
    autosaveSections(next, { debounceMs: 0 });
  }

  function pickImage(items: MediaItem[]) {
    const url = items[0]?.url;
    if (url && pickingFor != null) {
      const s = sections[pickingFor];
      patch(
        pickingFor,
        {
          image: { src: url, alt: s?.image?.alt || s?.content?.title || "" },
        },
        { debounceMs: 0 },
      );
    }
    setPickingFor(null);
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <div className="text-sm font-semibold">Image &amp; text</div>
          <div className="mt-1 text-xs text-muted-foreground">
            A photo beside a heading, some text and a button
          </div>
        </div>
        <Button
          type="button"
          size="sm"
          variant="secondary"
          disabled={indexes.length >= MAX_SECTIONS}
          onClick={add}
        >
          <Plus className="size-4" />
          Add
        </Button>
      </div>

      {indexes.map((i, n) => {
        const s = sections[i];
        const content = s?.content ?? {};
        const side: Side =
          s?.layout?.imagePosition === "right" ? "right" : "left";
        const hasImage = !!s?.image?.src;
        const hasBullets =
          !content.paragraphs?.length && (content.bullets?.length ?? 0) > 0;

        return (
          <div
            key={`${TYPE}-${i}`}
            className="space-y-3 rounded-lg border bg-card p-3.5 shadow-sm"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs font-medium text-muted-foreground">
                Section {n + 1}
              </div>
              <div className="flex items-center gap-1">
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  className="size-7"
                  aria-label="Move up the homepage"
                  disabled={i === 0}
                  onClick={() => move(i, -1)}
                >
                  <ChevronUp className="size-4" />
                </Button>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  className="size-7"
                  aria-label="Move down the homepage"
                  disabled={i === sections.length - 1}
                  onClick={() => move(i, 1)}
                >
                  <ChevronDown className="size-4" />
                </Button>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  className="size-7 text-muted-foreground hover:text-destructive"
                  aria-label="Remove section"
                  onClick={() => remove(i)}
                >
                  <Trash2 className="size-4" />
                </Button>
              </div>
            </div>

            <LabeledSwitch
              label="Show on homepage"
              description={hasImage ? undefined : "Choose an image first."}
              checked={s?.enabled !== false && hasImage}
              disabled={!hasImage}
              onCheckedChange={(v) =>
                patch(i, { enabled: v }, { debounceMs: 0 })
              }
            />

            <div className="flex items-center gap-3">
              <div className="relative h-16 w-24 shrink-0 overflow-hidden rounded-md border bg-muted">
                {hasImage ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={s.image.src}
                    alt=""
                    className="h-full w-full object-cover"
                  />
                ) : null}
              </div>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setPickingFor(i)}
              >
                {hasImage ? "Change image" : "Choose image"}
              </Button>
            </div>

            <LabeledChoice<Side>
              label="Image side"
              value={side}
              options={[
                { value: "left", label: "Left" },
                { value: "right", label: "Right" },
              ]}
              onChange={(v) =>
                patch(i, { layout: { imagePosition: v } }, { debounceMs: 0 })
              }
            />

            <LabeledInput
              label="Title"
              value={content.title ?? ""}
              onChange={(v) => patch(i, { content: { title: v } })}
            />
            <LabeledInput
              label="Subtitle"
              value={content.subtitle ?? ""}
              onChange={(v) => patch(i, { content: { subtitle: v } })}
            />

            <div className="space-y-1">
              <div className="text-xs font-medium">Text</div>
              <ParagraphsField
                paragraphs={content.paragraphs}
                onChange={(paragraphs) => patch(i, { content: { paragraphs } })}
              />
              {hasBullets ? (
                <div className="text-[11px] text-muted-foreground">
                  This section shows a list with icons. Text typed here replaces
                  it.
                </div>
              ) : null}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <LabeledInput
                label="Button label"
                value={content.cta?.label ?? ""}
                placeholder="Optional"
                onChange={(v) =>
                  patch(i, {
                    // No label, no button: an empty one would still render.
                    content: {
                      cta: v.trim()
                        ? { label: v, href: content.cta?.href || "/shop" }
                        : undefined,
                    },
                  })
                }
              />
              <LabeledInput
                label="Button link"
                value={content.cta?.href ?? ""}
                placeholder="/shop"
                disabled={!content.cta?.label}
                onChange={(v) =>
                  patch(i, {
                    content: {
                      cta: content.cta?.label
                        ? { label: content.cta.label, href: v }
                        : undefined,
                    },
                  })
                }
              />
            </div>
          </div>
        );
      })}

      <MediaLibrary
        open={pickingFor != null}
        onClose={() => setPickingFor(null)}
        onSelect={pickImage}
        companyId={session?.user?.companyId ?? ""}
        accept="images"
        session={session}
      />
    </div>
  );
}
