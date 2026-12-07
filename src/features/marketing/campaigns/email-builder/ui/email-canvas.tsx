"use client";

import { Fragment } from "react";
import { useDroppable } from "@dnd-kit/core";
import {
  SortableContext,
  useSortable,
  type SortingStrategy,
} from "@dnd-kit/sortable";
import { ArrowDown, ArrowUp, Copy, Plus, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import type { EmailSenderConfig } from "@/features/settings/email-config/types/email-sender-config.types";
import type { EmailBlock, EmailContent, EmailSettings } from "../content";
import { ELEMENT_BY_TYPE } from "../elements";
import type { EmailFonts } from "../fonts";
import { BlockView, EmailFooterView, EmailHeaderView } from "./block-view";

export const CANVAS_ID = "email-canvas";

// Blocks stay where they are while something is dragged; a line shows
// where it will land, and it moves there on drop.
const stayPut: SortingStrategy = () => null;

type Props = {
  content: EmailContent;
  sender: EmailSenderConfig | null;
  /** Shown in the header and footer when email settings have no name. */
  storeName: string;
  fonts: EmailFonts;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  mobile: boolean;
  /** Where a dragged element would land, while one is dragged. */
  dropIndex: number | null;
  /** True while anything is being dragged: hover tools stay hidden. */
  dragActive: boolean;
  /** A block just dropped, briefly highlighted. */
  flashId: string | null;
  onMove: (from: number, to: number) => void;
  onDuplicate: (id: string) => void;
  onRemove: (id: string) => void;
};

/**
 * The email being built: blocks between the fixed header and footer.
 * Click a block to edit it; drag it by its handle to move it.
 */
export function EmailCanvas({
  content,
  sender,
  storeName,
  fonts,
  selectedId,
  onSelect,
  mobile,
  dropIndex,
  dragActive,
  flashId,
  onMove,
  onDuplicate,
  onRemove,
}: Props) {
  const { settings, blocks } = content;
  const { setNodeRef, isOver } = useDroppable({ id: CANVAS_ID });

  return (
    <div
      className="min-h-full px-4 py-8 md:px-16"
      style={{ background: settings.background }}
      onClick={() => onSelect(null)}
    >
      <div
        ref={setNodeRef}
        className={cn(
          "mx-auto shadow-sm ring-1 ring-black/5 transition-[width]",
          dragActive && "cursor-grabbing",
        )}
        style={{
          width: mobile ? 375 : 600,
          maxWidth: "100%",
          background: settings.contentBackground,
          fontFamily: fonts.body,
          color: settings.textColor,
          ["--email-link" as string]: settings.linkColor,
          ["--email-heading-font" as string]: fonts.heading,
        }}
      >
        <EmailHeaderView sender={sender} storeName={storeName} />

        <SortableContext items={blocks.map((b) => b.id)} strategy={stayPut}>
          {blocks.map((block, i) => (
            <Fragment key={block.id}>
              {dropIndex === i && <DropLine />}
              <SortableBlock
                block={block}
                index={i}
                count={blocks.length}
                selected={block.id === selectedId}
                dragActive={dragActive}
                flash={block.id === flashId}
                onSelect={onSelect}
                onMove={onMove}
                onDuplicate={onDuplicate}
                onRemove={onRemove}
              >
                <BlockView
                  block={block}
                  settings={settings}
                  sender={sender}
                  mobile={mobile}
                />
              </SortableBlock>
            </Fragment>
          ))}
        </SortableContext>
        {dropIndex !== null &&
          dropIndex >= blocks.length &&
          blocks.length > 0 && <DropLine />}

        {blocks.length === 0 && (
          <div
            className={cn(
              "m-6 flex flex-col items-center justify-center gap-2 rounded-md border-2 border-dashed px-6 py-16 text-center text-sm",
              isOver || dropIndex !== null
                ? "border-blue-500 bg-blue-50 text-blue-700"
                : "border-neutral-300 text-neutral-500",
            )}
          >
            <Plus className="size-5" />
            Drag elements here, or click one on the left.
          </div>
        )}

        <EmailFooterView
          sender={sender}
          storeName={storeName}
          settings={settings}
        />
      </div>
    </div>
  );
}

function DropLine() {
  return (
    <div className="pointer-events-none relative z-30 h-0">
      <div className="absolute inset-x-2 -top-[2px] h-1 rounded-full bg-blue-500" />
      <div className="absolute -top-[5px] left-0 size-2.5 rounded-full border-2 border-blue-500 bg-white" />
      <div className="absolute -top-[5px] right-0 size-2.5 rounded-full border-2 border-blue-500 bg-white" />
    </div>
  );
}

/**
 * What follows the pointer while a block is dragged: a small copy of it,
 * so the email underneath and the drop line stay in view.
 */
export function BlockGhost({
  block,
  settings,
  fonts,
  sender,
  mobile,
  height,
}: {
  block: EmailBlock;
  settings: EmailSettings;
  fonts: EmailFonts;
  sender: EmailSenderConfig | null;
  mobile: boolean;
  /** The block's height on the canvas. */
  height: number;
}) {
  const width = mobile ? 375 : 600;
  const ghostWidth = 260;
  const scale = ghostWidth / width;
  const label = ELEMENT_BY_TYPE[block.type]?.label ?? "Block";
  return (
    <div
      className="relative cursor-grabbing overflow-hidden rounded-md shadow-2xl ring-2 ring-blue-500"
      style={{
        width: ghostWidth,
        height: Math.max(36, Math.min(height, 360) * scale),
        background: block.background || settings.contentBackground,
        fontFamily: fonts.body,
        color: settings.textColor,
        ["--email-heading-font" as string]: fonts.heading,
        rotate: "1.5deg",
      }}
    >
      <div
        style={{
          width,
          transform: `scale(${scale})`,
          transformOrigin: "top left",
        }}
      >
        <BlockView
          block={block}
          settings={settings}
          sender={sender}
          mobile={mobile}
        />
      </div>
      <span className="absolute left-0 top-0 rounded-br bg-blue-500 px-1.5 py-0.5 text-[10px] font-medium text-white">
        {label}
      </span>
    </div>
  );
}

function SortableBlock({
  block,
  index,
  count,
  selected,
  dragActive,
  flash,
  onSelect,
  onMove,
  onDuplicate,
  onRemove,
  children,
}: {
  block: EmailBlock;
  index: number;
  count: number;
  selected: boolean;
  dragActive: boolean;
  flash: boolean;
  onSelect: (id: string | null) => void;
  onMove: (from: number, to: number) => void;
  onDuplicate: (id: string) => void;
  onRemove: (id: string) => void;
  children: React.ReactNode;
}) {
  const { attributes, listeners, setNodeRef, isDragging } = useSortable({
    id: block.id,
    data: { from: "canvas" },
  });
  // Hover chrome only when nothing is being dragged.
  const hover = !dragActive;

  const label = ELEMENT_BY_TYPE[block.type]?.label ?? "Block";

  return (
    <div
      ref={setNodeRef}
      // The whole block is the handle: press and move to drag it, or
      // click without moving to select it.
      {...attributes}
      {...listeners}
      aria-label={`${label}. Click to edit, drag to move.`}
      className={cn(
        "group/block relative cursor-grab select-none outline-none active:cursor-grabbing",
        "focus-visible:ring-2 focus-visible:ring-blue-500",
        // Pictures and links mustn't start the browser's own drag.
        "[&_a]:pointer-events-none [&_img]:pointer-events-none",
        // Left in place, faded, while its copy is dragged.
        isDragging && "opacity-30",
      )}
      onClick={(e) => {
        // Links in the email are for readers: here a click selects.
        e.preventDefault();
        e.stopPropagation();
        onSelect(block.id);
      }}
    >
      {children}

      {/* Outline: on hover, and solid when selected. */}
      <div
        className={cn(
          "pointer-events-none absolute inset-0 z-10",
          isDragging
            ? "outline-2 -outline-offset-2 outline-dashed outline-blue-500"
            : selected && !dragActive
              ? "ring-2 ring-inset ring-blue-500"
              : hover &&
                "group-hover/block:ring-1 group-hover/block:ring-inset group-hover/block:ring-blue-400",
          flash && "animate-[email-drop-flash_900ms_ease-out]",
        )}
      />
      <span
        className={cn(
          "pointer-events-none absolute left-0 top-0 z-10 rounded-br bg-blue-500 px-1.5 py-0.5 text-[10px] font-medium text-white",
          selected && !dragActive
            ? "block"
            : hover
              ? "hidden group-hover/block:block"
              : "hidden",
        )}
      >
        {label}
      </span>

      {/* Tools, beside the email on the right. */}
      <div
        className={cn(
          "absolute left-full top-0 z-10 ml-2 flex flex-col gap-0.5 rounded-md border bg-background p-0.5 text-foreground shadow-sm",
          dragActive
            ? "hidden"
            : selected
              ? "flex"
              : "hidden group-hover/block:flex",
        )}
        onClick={(e) => e.stopPropagation()}
        // Buttons here click; they never start a drag.
        onPointerDown={(e) => e.stopPropagation()}
        onKeyDown={(e) => e.stopPropagation()}
      >
        <ToolButton
          label="Move up"
          disabled={index === 0}
          onClick={() => onMove(index, index - 1)}
        >
          <ArrowUp className="size-3.5" />
        </ToolButton>
        <ToolButton
          label="Move down"
          disabled={index === count - 1}
          onClick={() => onMove(index, index + 1)}
        >
          <ArrowDown className="size-3.5" />
        </ToolButton>
        <ToolButton label="Duplicate" onClick={() => onDuplicate(block.id)}>
          <Copy className="size-3.5" />
        </ToolButton>
        <ToolButton
          label="Delete"
          onClick={() => onRemove(block.id)}
          className="hover:text-destructive"
        >
          <Trash2 className="size-3.5" />
        </ToolButton>
      </div>
    </div>
  );
}

function ToolButton({
  label,
  onClick,
  disabled,
  className,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className={cn(
        "flex size-7 items-center justify-center rounded hover:bg-muted disabled:pointer-events-none disabled:opacity-30",
        className,
      )}
    >
      {children}
    </button>
  );
}
