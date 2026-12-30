"use client";

import { LinkField } from "./link-field";
import { motion } from "framer-motion";
import { ChevronDown, ChevronUp, Plus, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/shared/ui/button";
import { LabeledInput } from "../helpers/helpers";
import type { ProductNote } from "../types/storefront-config.types";
import { PRODUCT_NOTE_ICONS } from "./product-note-icons";
import { useStableKeys } from "./use-stable-keys";

const MAX_NOTES = 5;

/** The lines under the Add to bag button, in the merchant's own order. */
export function ProductNotesList({
  notes,
  onChange,
}: {
  notes: ProductNote[];
  onChange: (next: ProductNote[], debounceMs?: number) => void;
}) {
  const { keys, swap, removeAt } = useStableKeys(notes.length);

  const setNote = (k: number, changes: ProductNote, debounceMs?: number) =>
    onChange(
      notes.map((n, i) => (i === k ? { ...n, ...changes } : n)),
      debounceMs,
    );

  const move = (k: number, dir: -1 | 1) => {
    const j = k + dir;
    if (j < 0 || j >= notes.length) return;
    const next = [...notes];
    [next[k], next[j]] = [next[j], next[k]];
    swap(k, j);
    onChange(next, 0);
  };

  return (
    <div className="space-y-3">
      {notes.map((note, k) => (
        <motion.div
          key={keys[k] ?? k}
          layout
          transition={{ type: "spring", stiffness: 500, damping: 38 }}
          className="space-y-3 rounded-md border bg-card p-3"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="text-xs font-medium text-muted-foreground">
              Note {k + 1}
            </div>
            <div className="flex items-center gap-1">
              <Button
                type="button"
                size="icon"
                variant="ghost"
                className="size-7"
                aria-label={`Move note ${k + 1} up`}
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
                aria-label={`Move note ${k + 1} down`}
                disabled={k === notes.length - 1}
                onClick={() => move(k, 1)}
              >
                <ChevronDown className="size-4" />
              </Button>
              <Button
                type="button"
                size="icon"
                variant="ghost"
                className="size-7 text-muted-foreground hover:text-destructive"
                aria-label={`Remove note ${k + 1}`}
                onClick={() => {
                  removeAt(k);
                  onChange(
                    notes.filter((_, i) => i !== k),
                    0,
                  );
                }}
              >
                <Trash2 className="size-4" />
              </Button>
            </div>
          </div>

          <div
            role="radiogroup"
            aria-label={`Icon for note ${k + 1}`}
            className="flex flex-wrap gap-1.5"
          >
            {PRODUCT_NOTE_ICONS.map(({ key, label, Icon }) => {
              const selected = (note.icon ?? "info") === key;
              return (
                <button
                  key={key}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  aria-label={label}
                  title={label}
                  onClick={() => setNote(k, { icon: key }, 0)}
                  className={cn(
                    "grid size-9 place-items-center rounded-md border text-muted-foreground transition-colors hover:text-foreground",
                    selected && "border-primary bg-primary/5 text-primary",
                  )}
                >
                  <Icon className="size-4" aria-hidden />
                </button>
              );
            })}
          </div>

          <LabeledInput
            label="Heading"
            value={note.title ?? ""}
            placeholder="Delivery in Lagos"
            onChange={(v) => setNote(k, { title: v })}
          />
          <LabeledInput
            label="Text"
            value={note.text ?? ""}
            placeholder="1 to 2 days"
            onChange={(v) => setNote(k, { text: v })}
          />
          <LinkField
            label="Link (optional)"
            clearable
            value={note.href ?? ""}
            onChange={(v) => setNote(k, { href: v })}
          />
        </motion.div>
      ))}

      {notes.length < MAX_NOTES ? (
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() =>
            onChange(
              [...notes, { icon: PRODUCT_NOTE_ICONS[notes.length].key }],
              0,
            )
          }
        >
          <Plus className="size-4" />
          Add note
        </Button>
      ) : null}
    </div>
  );
}
