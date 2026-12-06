"use client";

import { useState } from "react";
import { Mark, mergeAttributes, type Editor } from "@tiptap/react";
import { Baseline } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/ui/popover";
import { cn } from "@/lib/utils";

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    textColor: {
      setTextColor: (color: string) => ReturnType;
      unsetTextColor: () => ReturnType;
    };
  }
}

/** #abc, #aabbcc or rgb(…) as #aabbcc; null for anything else. */
export function toHex(value: string | null | undefined): string | null {
  const v = (value ?? "").trim().toLowerCase();
  if (/^#[0-9a-f]{6}$/.test(v)) return v;
  if (/^#[0-9a-f]{3}$/.test(v)) {
    return `#${[...v.slice(1)].map((c) => c + c).join("")}`;
  }
  const m = v.match(
    /^rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*(?:,\s*[\d.]+\s*)?\)$/,
  );
  if (!m) return null;
  return `#${m
    .slice(1, 4)
    .map((n) => Math.min(255, Number(n)).toString(16).padStart(2, "0"))
    .join("")}`;
}

/**
 * Colour on words, written as <span style="color: #rrggbb">, which the
 * email renderer keeps. Browsers read colours back as rgb(), so they are
 * turned into hex again when an email is opened.
 */
export const TextColor = Mark.create({
  name: "textColor",

  addAttributes() {
    return {
      color: {
        default: null,
        parseHTML: (el) => toHex((el as HTMLElement).style.color),
        renderHTML: (attrs) =>
          attrs.color ? { style: `color: ${attrs.color}` } : {},
      },
    };
  },

  parseHTML() {
    return [
      {
        tag: "span",
        getAttrs: (el) =>
          toHex((el as HTMLElement).style.color) ? null : false,
      },
    ];
  },

  renderHTML({ HTMLAttributes }) {
    return ["span", mergeAttributes(HTMLAttributes), 0];
  },

  addCommands() {
    return {
      setTextColor:
        (color) =>
        ({ commands }) =>
          commands.setMark(this.name, { color }),
      unsetTextColor:
        () =>
        ({ commands }) =>
          commands.unsetMark(this.name),
    };
  },
});

// Everyday colours, after the email's own.
const PALETTE = [
  "#111111",
  "#555555",
  "#999999",
  "#ffffff",
  "#b91c1c",
  "#c2410c",
  "#a16207",
  "#15803d",
  "#1d4ed8",
  "#7e22ce",
];

/** The toolbar's text colour: swatches, a picker, and back to default. */
export function TextColorButton({
  editor,
  colors,
}: {
  editor: Editor;
  /** The email's own colours, offered first. */
  colors: string[];
}) {
  const [open, setOpen] = useState(false);
  const current = toHex(editor.getAttributes("textColor").color as string);
  const swatches = [
    ...new Set(
      [...colors, ...PALETTE]
        .map((c) => toHex(c))
        .filter((c): c is string => !!c),
    ),
  ];

  const apply = (color: string | null) => {
    const chain = editor.chain().focus();
    if (color) chain.setTextColor(color).run();
    else chain.unsetTextColor().run();
    setOpen(false);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          className={cn(
            "h-7 w-7 flex-col gap-0 p-0",
            current && "bg-muted text-foreground",
          )}
          aria-label="Text colour"
          title="Text colour"
        >
          <Baseline className="size-3.5" />
          <span
            className="h-[3px] w-3.5 rounded-full border border-border"
            style={{ background: current ?? "transparent" }}
          />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-60 space-y-3 p-3">
        <div className="grid grid-cols-7 gap-1.5">
          {swatches.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => apply(c)}
              aria-label={c}
              title={c}
              className={cn(
                "size-6 rounded-md border",
                current === c && "ring-2 ring-ring ring-offset-1",
              )}
              style={{ background: c }}
            />
          ))}
        </div>
        <div className="flex items-center justify-between gap-2">
          <label className="flex cursor-pointer items-center gap-2 text-xs text-muted-foreground hover:text-foreground">
            <span
              className="relative size-6 overflow-hidden rounded-md border"
              style={{ background: current ?? "#111111" }}
            >
              <input
                type="color"
                value={current ?? "#111111"}
                // Live while the picker is open; the words stay selected.
                onChange={(e) =>
                  editor.chain().setTextColor(e.target.value).run()
                }
                className="absolute inset-0 size-full cursor-pointer opacity-0"
                aria-label="Pick any colour"
              />
            </span>
            Any colour
          </label>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            className="h-7 px-2 text-xs"
            onClick={() => apply(null)}
            disabled={!current}
          >
            Default
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
