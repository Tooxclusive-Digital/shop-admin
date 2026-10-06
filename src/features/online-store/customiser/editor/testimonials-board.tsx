/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import * as React from "react";
import { ChevronDown, ChevronUp, Plus, Star, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/shared/ui/button";
import { Textarea } from "@/shared/ui/textarea";
import { LabeledChoice, LabeledInput, LabeledSwitch } from "../helpers/helpers";

/**
 * Testimonials (the storefront's testimonials section): one section with
 * a list of quotes, each with a name, an optional role and a star rating.
 * Edits merge into the section, so one built by hand keeps anything this
 * doesn't show.
 */

const TYPE = "testimonials";
const MAX_ITEMS = 12;

type Item = {
  name: string;
  quote: string;
  rating: 1 | 2 | 3 | 4 | 5;
  role?: string;
};

type Columns = "1" | "2" | "3";

export function TestimonialsBoard({
  sections,
  autosaveSections,
}: {
  sections: any[];
  autosaveSections: (next: any[], opts?: { debounceMs?: number }) => void;
}) {
  const idx = sections.findIndex((s) => s?.type === TYPE);
  const section = idx >= 0 ? sections[idx] : null;
  const items: Item[] = section?.items ?? [];

  function ensureSectionThenPatch(
    changes: Record<string, unknown>,
    opts?: { debounceMs?: number },
  ) {
    if (idx >= 0) {
      autosaveSections(
        sections.map((s, i) => (i === idx ? { ...s, ...changes } : s)),
        opts,
      );
      return;
    }
    const created = {
      type: TYPE,
      enabled: true,
      title: "What our customers say",
      subtitle: "",
      items: [],
      layout: { columns: 3 },
      ...changes,
    };
    autosaveSections([...sections, created], { debounceMs: 0, ...opts });
  }

  function setItems(next: Item[], opts?: { debounceMs?: number }) {
    ensureSectionThenPatch({ items: next }, opts);
  }

  function addItem() {
    setItems([...items, { name: "", quote: "", rating: 5 }], {
      debounceMs: 0,
    });
  }

  function patchItem(i: number, changes: Partial<Item>) {
    setItems(items.map((it, j) => (j === i ? { ...it, ...changes } : it)));
  }

  function moveItem(i: number, dir: -1 | 1) {
    const j = i + dir;
    if (j < 0 || j >= items.length) return;
    const next = [...items];
    [next[i], next[j]] = [next[j], next[i]];
    setItems(next, { debounceMs: 0 });
  }

  /** Moves the whole section among the homepage's sections. */
  function moveSection(dir: -1 | 1) {
    const j = idx + dir;
    if (idx < 0 || j < 0 || j >= sections.length) return;
    const next = [...sections];
    [next[idx], next[j]] = [next[j], next[idx]];
    autosaveSections(next, { debounceMs: 0 });
  }

  function removeSection() {
    autosaveSections(
      sections.filter((_, i) => i !== idx),
      { debounceMs: 0 },
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <div className="text-sm font-semibold">Testimonials</div>
          <div className="mt-1 text-xs text-muted-foreground">
            Quotes from your customers, with a star rating
          </div>
        </div>
        <Button
          type="button"
          size="sm"
          variant="secondary"
          disabled={items.length >= MAX_ITEMS}
          onClick={addItem}
        >
          <Plus className="size-4" />
          Add
        </Button>
      </div>

      {section && (
        <div className="space-y-3 rounded-lg border bg-muted/20 p-3.5">
          <div className="flex items-center justify-between gap-2">
            <LabeledSwitch
              label="Show on homepage"
              description={
                items.some((it) => it.quote.trim())
                  ? undefined
                  : "Shows once a quote is filled in."
              }
              checked={section.enabled !== false}
              onCheckedChange={(v) =>
                ensureSectionThenPatch({ enabled: v }, { debounceMs: 0 })
              }
            />
            <div className="flex shrink-0 items-center gap-1">
              <Button
                type="button"
                size="icon"
                variant="ghost"
                className="size-7"
                aria-label="Move up the homepage"
                disabled={idx === 0}
                onClick={() => moveSection(-1)}
              >
                <ChevronUp className="size-4" />
              </Button>
              <Button
                type="button"
                size="icon"
                variant="ghost"
                className="size-7"
                aria-label="Move down the homepage"
                disabled={idx === sections.length - 1}
                onClick={() => moveSection(1)}
              >
                <ChevronDown className="size-4" />
              </Button>
              <Button
                type="button"
                size="icon"
                variant="ghost"
                className="size-7 text-muted-foreground hover:text-destructive"
                aria-label="Remove testimonials"
                onClick={removeSection}
              >
                <Trash2 className="size-4" />
              </Button>
            </div>
          </div>
          <LabeledInput
            label="Title"
            value={section.title ?? ""}
            onChange={(v) => ensureSectionThenPatch({ title: v })}
          />
          <LabeledInput
            label="Subtitle"
            value={section.subtitle ?? ""}
            onChange={(v) => ensureSectionThenPatch({ subtitle: v })}
          />
          <LabeledChoice<Columns>
            label="Columns"
            value={String(section.layout?.columns ?? 2) as Columns}
            options={[
              { value: "1", label: "1" },
              { value: "2", label: "2" },
              { value: "3", label: "3" },
            ]}
            onChange={(v) =>
              ensureSectionThenPatch(
                { layout: { ...section.layout, columns: Number(v) } },
                { debounceMs: 0 },
              )
            }
          />
        </div>
      )}

      {items.map((item, i) => (
        <div
          key={i}
          className="space-y-3 rounded-lg border bg-card p-3.5 shadow-sm"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="text-xs font-medium text-muted-foreground">
              Quote {i + 1}
            </div>
            <div className="flex items-center gap-1">
              <Button
                type="button"
                size="icon"
                variant="ghost"
                className="size-7"
                aria-label="Move up"
                disabled={i === 0}
                onClick={() => moveItem(i, -1)}
              >
                <ChevronUp className="size-4" />
              </Button>
              <Button
                type="button"
                size="icon"
                variant="ghost"
                className="size-7"
                aria-label="Move down"
                disabled={i === items.length - 1}
                onClick={() => moveItem(i, 1)}
              >
                <ChevronDown className="size-4" />
              </Button>
              <Button
                type="button"
                size="icon"
                variant="ghost"
                className="size-7 text-muted-foreground hover:text-destructive"
                aria-label="Remove quote"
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
          </div>

          <div className="space-y-1">
            <div className="text-xs font-medium">Quote</div>
            <Textarea
              rows={3}
              value={item.quote}
              placeholder="What they said"
              onChange={(e) => patchItem(i, { quote: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <LabeledInput
              label="Name"
              value={item.name}
              onChange={(v) => patchItem(i, { name: v })}
            />
            <LabeledInput
              label="Role"
              value={item.role ?? ""}
              placeholder="Optional, e.g. Bride"
              onChange={(v) => patchItem(i, { role: v || undefined })}
            />
          </div>

          <div className="space-y-1">
            <div className="text-xs font-medium">Rating</div>
            <div className="flex gap-0.5" role="radiogroup" aria-label="Rating">
              {([1, 2, 3, 4, 5] as const).map((n) => (
                <button
                  key={n}
                  type="button"
                  role="radio"
                  aria-checked={item.rating === n}
                  aria-label={`${n} star${n === 1 ? "" : "s"}`}
                  onClick={() => patchItem(i, { rating: n })}
                  className="p-0.5"
                >
                  <Star
                    className={cn(
                      "size-5",
                      n <= item.rating
                        ? "fill-amber-400 text-amber-400"
                        : "text-muted-foreground/40",
                    )}
                  />
                </button>
              ))}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
