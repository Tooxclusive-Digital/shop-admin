/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { motion } from "framer-motion";
import { ChevronDown, ChevronUp, Plus, Trash2 } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { Textarea } from "@/shared/ui/textarea";
import {
  LabeledInput,
  LabeledSwitch,
  findSectionIndex,
} from "../helpers/helpers";
import { useStableKeys } from "./use-stable-keys";

const TYPE = "textColumns";
const MAX_COLUMNS = 4;

type Column = {
  title?: string;
  text?: string;
  cta?: { label: string; href: string };
};

/** Short texts side by side: delivery, returns, how to reach the shop. */
export function TextColumnsBoard({
  sections,
  autosaveSections,
}: {
  sections: any[];
  autosaveSections: (next: any[], opts?: { debounceMs?: number }) => void;
}) {
  const index = findSectionIndex(sections, TYPE);
  const section = index >= 0 ? sections[index] : null;
  const items: Column[] = Array.isArray(section?.items) ? section.items : [];
  const { keys, swap, removeAt } = useStableKeys(items.length);
  const written = items.some((c) => c.text?.trim());

  const patch = (changes: any, debounceMs?: number) =>
    autosaveSections(
      sections.map((s, i) => (i === index ? { ...s, ...changes } : s)),
      debounceMs === undefined ? undefined : { debounceMs },
    );
  const setColumn = (k: number, changes: Column) =>
    patch({ items: items.map((c, i) => (i === k ? { ...c, ...changes } : c)) });

  const add = () =>
    // Hidden until something is written; headings alone say nothing.
    autosaveSections(
      [
        ...sections,
        {
          id: crypto.randomUUID(),
          type: TYPE,
          enabled: false,
          title: "",
          items: [
            { title: "Delivery", text: "" },
            { title: "Returns", text: "" },
            { title: "Contact", text: "" },
          ],
        },
      ],
      { debounceMs: 0 },
    );

  const move = (k: number, dir: -1 | 1) => {
    const j = k + dir;
    if (j < 0 || j >= items.length) return;
    const next = [...items];
    [next[k], next[j]] = [next[j], next[k]];
    swap(k, j);
    patch({ items: next }, 0);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <div className="text-sm font-semibold">Text columns</div>
          <div className="mt-1 text-xs text-muted-foreground">
            Short notes side by side, such as delivery and returns
          </div>
        </div>
        {section ? null : (
          <Button type="button" size="sm" variant="secondary" onClick={add}>
            <Plus className="size-4" />
            Add
          </Button>
        )}
      </div>

      {section ? (
        <div className="space-y-3 rounded-lg border bg-card p-3.5 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <div className="text-xs text-muted-foreground">
              Move it under Homepage order
            </div>
            <Button
              type="button"
              size="icon"
              variant="ghost"
              className="size-7 text-muted-foreground hover:text-destructive"
              aria-label="Remove text columns"
              onClick={() =>
                autosaveSections(
                  sections.filter((_, i) => i !== index),
                  { debounceMs: 0 },
                )
              }
            >
              <Trash2 className="size-4" />
            </Button>
          </div>

          <LabeledSwitch
            label="Show on homepage"
            description={written ? undefined : "Write in a column first."}
            checked={section.enabled !== false && written}
            disabled={!written}
            onCheckedChange={(v) => patch({ enabled: v }, 0)}
          />
          <LabeledInput
            label="Title"
            value={section.title ?? ""}
            placeholder="Optional"
            onChange={(v) => patch({ title: v })}
          />

          {items.map((column, k) => (
            <motion.div
              key={keys[k] ?? k}
              layout
              transition={{ type: "spring", stiffness: 500, damping: 38 }}
              className="space-y-3 rounded-md border bg-card p-3"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="text-xs font-medium text-muted-foreground">
                  Column {k + 1}
                </div>
                <div className="flex items-center gap-1">
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    className="size-7"
                    aria-label={`Move column ${k + 1} up`}
                    disabled={k === 0}
                    onClick={() => move(k, -1)}
                  >
                    <ChevronUp className="size-4" />
                  </Button>
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    className="size-7"
                    aria-label={`Move column ${k + 1} down`}
                    disabled={k === items.length - 1}
                    onClick={() => move(k, 1)}
                  >
                    <ChevronDown className="size-4" />
                  </Button>
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    className="size-7 text-muted-foreground hover:text-destructive"
                    aria-label={`Remove column ${k + 1}`}
                    onClick={() => {
                      removeAt(k);
                      patch({ items: items.filter((_, i) => i !== k) }, 0);
                    }}
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </div>
              </div>
              <LabeledInput
                label="Heading"
                value={column.title ?? ""}
                onChange={(v) => setColumn(k, { title: v })}
              />
              <div className="space-y-1">
                <div className="text-xs font-medium">Text</div>
                <Textarea
                  aria-label={`Text for column ${k + 1}`}
                  rows={3}
                  value={column.text ?? ""}
                  onChange={(e) => setColumn(k, { text: e.target.value })}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <LabeledInput
                  label="Link label"
                  value={column.cta?.label ?? ""}
                  placeholder="Optional"
                  onChange={(v) =>
                    setColumn(k, {
                      cta: v.trim()
                        ? { label: v, href: column.cta?.href || "/contact" }
                        : undefined,
                    })
                  }
                />
                <LabeledInput
                  label="Link"
                  value={column.cta?.href ?? ""}
                  placeholder="/contact"
                  disabled={!column.cta?.label}
                  onChange={(v) =>
                    column.cta &&
                    setColumn(k, { cta: { label: column.cta.label, href: v } })
                  }
                />
              </div>
            </motion.div>
          ))}

          {items.length < MAX_COLUMNS ? (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() =>
                patch({ items: [...items, { title: "", text: "" }] }, 0)
              }
            >
              <Plus className="size-4" />
              Add column
            </Button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
