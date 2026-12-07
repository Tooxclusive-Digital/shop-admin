"use client";

import Link from "next/link";
import { useDraggable } from "@dnd-kit/core";
import { ExternalLink } from "lucide-react";
import { cn } from "@/lib/utils";
import type { BlockType, EmailSettings } from "../content";
import { ELEMENTS, type ElementInfo } from "../elements";
import type { EmailFonts } from "../fonts";
import { ColorField, Field, Segmented } from "./fields";

export const PALETTE_PREFIX = "palette:";

/** The Add tab: drag an element onto the email, or click to add it. */
export function AddPanel({ onAdd }: { onAdd: (type: BlockType) => void }) {
  return (
    <div className="space-y-3">
      <p className="text-xs text-muted-foreground">
        Drag onto the email, or click to add below the selected block.
      </p>
      <div className="grid grid-cols-2 gap-2">
        {ELEMENTS.map((el) => (
          <PaletteTile key={el.type} element={el} onAdd={onAdd} />
        ))}
      </div>
    </div>
  );
}

function PaletteTile({
  element,
  onAdd,
}: {
  element: ElementInfo;
  onAdd: (type: BlockType) => void;
}) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `${PALETTE_PREFIX}${element.type}`,
    data: { from: "palette", type: element.type },
  });
  const Icon = element.icon;
  return (
    <button
      ref={setNodeRef}
      type="button"
      {...attributes}
      // Pointer drags only: Enter and Space click, which adds the block.
      onPointerDown={
        listeners?.onPointerDown as
          React.PointerEventHandler<HTMLButtonElement> | undefined
      }
      onClick={() => onAdd(element.type)}
      title={element.hint}
      className={cn(
        "flex h-20 cursor-grab flex-col items-center justify-center gap-1.5 rounded-md border bg-background text-xs transition-colors",
        "hover:border-foreground/30 hover:bg-muted/50 active:cursor-grabbing",
        isDragging && "opacity-40",
      )}
    >
      <Icon className="size-5 text-muted-foreground" />
      {element.label}
    </button>
  );
}

/** What a palette tile looks like under the pointer while dragged. */
export function PaletteDragChip({ type }: { type: BlockType }) {
  const el = ELEMENTS.find((e) => e.type === type);
  if (!el) return null;
  const Icon = el.icon;
  return (
    <div className="flex h-11 w-40 items-center gap-2 rounded-md border bg-background px-3 text-sm shadow-lg">
      <Icon className="size-4 text-muted-foreground" />
      {el.label}
    </div>
  );
}

/** What the Store font choice will look like, in words. */
function storeFontHint(fonts: EmailFonts): string {
  if (fonts.loading) return "Reading your store's fonts…";
  const { body, heading } = fonts.store;
  if (!body && !heading) {
    return "Your store uses standard fonts, so this looks like Modern.";
  }
  const named =
    heading && body && heading !== body
      ? `Headings in ${heading}, text in ${body}.`
      : `${heading ?? body} for headings and text.`;
  return `${named} Gmail and Outlook don't show store fonts, so they use a standard one.`;
}

/** The Email tab: colours and type for the whole email. */
export function EmailSettingsPanel({
  settings,
  fonts,
  onChange,
}: {
  settings: EmailSettings;
  fonts: EmailFonts;
  onChange: (patch: Partial<EmailSettings>) => void;
}) {
  return (
    <div className="space-y-5">
      <Field
        label="Font"
        hint={settings.font === "store" ? storeFontHint(fonts) : undefined}
      >
        <Segmented
          ariaLabel="Font"
          value={settings.font}
          onChange={(font) => onChange({ font })}
          options={[
            {
              value: "store",
              label: (
                <span style={{ fontFamily: fonts.store.stack ?? undefined }}>
                  Store
                </span>
              ),
            },
            { value: "sans", label: <span className="font-sans">Modern</span> },
            {
              value: "serif",
              label: <span className="font-serif">Classic</span>,
            },
          ]}
        />
      </Field>
      <ColorField
        label="Text"
        value={settings.textColor}
        onChange={(textColor) => onChange({ textColor })}
      />
      <ColorField
        label="Links"
        value={settings.linkColor}
        onChange={(linkColor) => onChange({ linkColor })}
      />
      <ColorField
        label="Buttons"
        value={settings.buttonColor}
        onChange={(buttonColor) => onChange({ buttonColor })}
      />
      <ColorField
        label="Email background"
        value={settings.contentBackground}
        onChange={(contentBackground) =>
          // A footer that matched the email keeps matching it.
          onChange(
            settings.footerBackground.toLowerCase() ===
              settings.contentBackground.toLowerCase()
              ? { contentBackground, footerBackground: contentBackground }
              : { contentBackground },
          )
        }
      />
      <ColorField
        label="Footer"
        value={settings.footerBackground}
        onChange={(footerBackground) => onChange({ footerBackground })}
      />
      <ColorField
        label="Page behind the email"
        value={settings.background}
        onChange={(background) => onChange({ background })}
      />
      <div className="rounded-md bg-muted/50 p-3 text-xs text-muted-foreground">
        The logo, address and social links are the same in every email. Change
        them in{" "}
        <Link
          href="/settings/email-configuration"
          target="_blank"
          className="inline-flex items-center gap-0.5 underline underline-offset-2"
        >
          Email settings <ExternalLink className="size-3" />
        </Link>
        .
      </div>
    </div>
  );
}
