"use client";

import Link from "next/link";
import { useDraggable } from "@dnd-kit/core";
import { ExternalLink } from "lucide-react";
import { cn } from "@/lib/utils";
import type { BlockType, EmailSettings } from "../content";
import { ELEMENTS, type ElementInfo } from "../elements";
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

/** The Email tab: colours and type for the whole email. */
export function EmailSettingsPanel({
  settings,
  onChange,
}: {
  settings: EmailSettings;
  onChange: (patch: Partial<EmailSettings>) => void;
}) {
  return (
    <div className="space-y-5">
      <Field label="Font">
        <Segmented
          ariaLabel="Font"
          value={settings.font}
          onChange={(font) => onChange({ font })}
          options={[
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
        onChange={(contentBackground) => onChange({ contentBackground })}
      />
      <ColorField
        label="Page behind the email"
        value={settings.background}
        onChange={(background) => onChange({ background })}
      />
      <div className="rounded-md bg-muted/50 p-3 text-xs text-muted-foreground">
        The logo, footer, address and social links are the same in every email.
        Change them in{" "}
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
