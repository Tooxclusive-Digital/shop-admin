"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  pointerWithin,
  useSensor,
  useSensors,
  type CollisionDetection,
  type DragEndEvent,
  type DragMoveEvent,
  type DragStartEvent,
  type DropAnimation,
  type Modifier,
} from "@dnd-kit/core";
import { getEventCoordinates } from "@dnd-kit/utilities";
import { Loader2 } from "lucide-react";
import { getApiErrorMessage } from "@/shared/lib/get-api-error-message";
import { cn } from "@/lib/utils";
import type { BlockType, EmailBlock } from "../content";
import { useEmailBuilder, useEmailPreview } from "../use-email-builder";
import { googleFontHref, useEmailFonts } from "../fonts";
import { useAccessibleStores } from "@/features/settings/stores/core/hooks/use-accessible-stores";
import { BlockSettings } from "./block-settings";
import { EMAIL_TEXT_CSS } from "./block-view";
import { BuilderTopBar, type BuilderView } from "./builder-topbar";
import { BlockGhost, CANVAS_ID, EmailCanvas } from "./email-canvas";
import { PreviewFrame } from "./preview-frame";
import {
  AddPanel,
  EmailSettingsPanel,
  PaletteDragChip,
} from "./sidebar-panels";

type Tab = "add" | "edit" | "email";

const TABS: Array<{ id: Tab; label: string }> = [
  { id: "add", label: "Add" },
  { id: "edit", label: "Edit" },
  { id: "email", label: "Email" },
];

// The header is about this tall; dropping over it puts a block first.
const HEADER_DROP_ZONE = 100;

/** What's under the pointer: a block, or else the email around them. */
const collisions: CollisionDetection = (args) => {
  const hits = pointerWithin(args);
  const blocks = hits.filter((h) => h.id !== CANVAS_ID);
  return blocks.length ? blocks : hits;
};

/** The dragged copy sits just below and right of the pointer. */
const besidePointer: Modifier = ({
  activatorEvent,
  activeNodeRect,
  transform,
}) => {
  const at = activatorEvent ? getEventCoordinates(activatorEvent) : null;
  if (!at || !activeNodeRect) return transform;
  return {
    ...transform,
    x: transform.x + at.x - activeNodeRect.left + 14,
    y: transform.y + at.y - activeNodeRect.top + 14,
  };
};

// On drop the copy fades; the block is already in its new place.
const fadeOut: DropAnimation = {
  duration: 150,
  easing: "ease-out",
  keyframes: () => [{ opacity: 1 }, { opacity: 0 }],
  sideEffects: null,
};

type Dragging =
  | { kind: "palette"; type: BlockType }
  | { kind: "block"; id: string; height: number };

/** The email builder, full screen: sidebar, canvas, preview. */
export function EmailBuilder({ campaignId }: { campaignId: string }) {
  const router = useRouter();
  const b = useEmailBuilder(campaignId);
  const { data: stores } = useAccessibleStores();
  const storeName =
    stores?.find((s) => s.id === b.campaign?.storeId)?.name ?? "";
  const [tab, setTab] = useState<Tab>("add");
  const [view, setView] = useState<BuilderView>("edit");
  const [mobile, setMobile] = useState(false);
  const [dragging, setDragging] = useState<Dragging | null>(null);
  const [dropIndex, setDropIndex] = useState<number | null>(null);
  const [flashId, setFlashId] = useState<string | null>(null);

  const editable =
    b.campaign?.status === "draft" || b.campaign?.status === "scheduled";

  // Sent emails can't change: show the campaign instead.
  useEffect(() => {
    if (b.campaign && !editable) {
      router.replace(`/marketing/campaigns/${campaignId}`);
    }
  }, [b.campaign, editable, router, campaignId]);

  const fonts = useEmailFonts(b.content?.settings.font, b.campaign?.storeId);

  const preview = useEmailPreview(
    b.campaign?.storeId,
    b.content,
    { subject: b.campaign?.subject, previewText: b.campaign?.previewText },
    view === "preview",
  );

  // A press that moves 4px is a drag; less is a click (select).
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
  );

  if (b.isError) {
    return (
      <div className="p-6 text-sm text-destructive">
        Couldn&apos;t load this campaign.
      </div>
    );
  }
  if (b.isLoading || !b.content || !b.campaign || !editable) {
    return (
      <div className="flex h-screen items-center justify-center text-muted-foreground">
        <Loader2 className="size-5 animate-spin" />
      </div>
    );
  }

  const content = b.content;
  const blocks = content.blocks;

  const select = (id: string | null) => {
    b.setSelectedId(id);
    if (id) setTab("edit");
  };

  const add = (type: BlockType, index?: number) => {
    b.addBlock(type, index);
    setTab("edit");
  };

  // ── Dragging ──────────────────────────────────────────────
  const landingIndex = (e: DragMoveEvent): number | null => {
    const { over } = e;
    if (!over) return null;
    const start = e.activatorEvent as PointerEvent;
    const y =
      typeof start?.clientY === "number"
        ? start.clientY + e.delta.y
        : over.rect.top + over.rect.height / 2;
    if (over.id === CANVAS_ID) {
      return y < over.rect.top + HEADER_DROP_ZONE ? 0 : blocks.length;
    }
    const i = blocks.findIndex((x) => x.id === over.id);
    if (i < 0) return null;
    return y > over.rect.top + over.rect.height / 2 ? i + 1 : i;
  };

  /** Where the drag would land, or null where it would change nothing. */
  const target = (e: DragMoveEvent, d: Dragging): number | null => {
    const at = landingIndex(e);
    if (at === null || d.kind === "palette") return at;
    const from = blocks.findIndex((x) => x.id === d.id);
    // Just above or below itself: it stays put.
    return at === from || at === from + 1 ? null : at;
  };

  const onDragStart = (e: DragStartEvent) => {
    const data = e.active.data.current as
      { from: "palette"; type: BlockType } | { from: "canvas" } | undefined;
    if (data?.from === "palette") {
      setDragging({ kind: "palette", type: data.type });
    } else if (data?.from === "canvas") {
      setDragging({
        kind: "block",
        id: String(e.active.id),
        height: e.active.rect.current.initial?.height ?? 200,
      });
    }
  };

  const onDragMove = (e: DragMoveEvent) => {
    if (!dragging) return;
    const next = target(e, dragging);
    if (next !== dropIndex) setDropIndex(next);
  };

  const flash = (id: string) => {
    setFlashId(id);
    setTimeout(() => setFlashId((f) => (f === id ? null : f)), 900);
  };

  const onDragEnd = (e: DragEndEvent) => {
    const d = dragging;
    setDragging(null);
    setDropIndex(null);
    if (!d) return;
    const at = target(e, d);
    if (at === null) return;
    if (d.kind === "palette") {
      add(d.type, at);
      return;
    }
    const from = blocks.findIndex((x) => x.id === d.id);
    if (from < 0) return;
    // Taking it out first shifts everything below it up by one.
    b.moveBlock(from, at > from ? at - 1 : at);
    select(d.id);
    flash(d.id);
  };

  const onDragCancel = () => {
    setDragging(null);
    setDropIndex(null);
  };

  const draggedBlock =
    dragging?.kind === "block"
      ? (blocks.find((x) => x.id === dragging.id) ?? null)
      : null;

  const selected: EmailBlock | null = b.selected;

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={collisions}
      onDragStart={onDragStart}
      onDragMove={onDragMove}
      onDragEnd={onDragEnd}
      onDragCancel={onDragCancel}
    >
      <style>{EMAIL_TEXT_CSS}</style>
      {/* The store's fonts, for the canvas and the Store font option. */}
      {fonts.load.length > 0 && (
        <style>
          {fonts.load
            .map((f) => `@import url("${googleFontHref(f)}");`)
            .join("\n")}
        </style>
      )}
      <div className="flex h-screen w-full flex-col overflow-hidden bg-muted">
        <BuilderTopBar
          campaignId={campaignId}
          title={b.campaign.subject}
          saveState={b.saveState}
          onRetrySave={() => void b.flush()}
          flush={b.flush}
          mobile={mobile}
          onMobileChange={setMobile}
          view={view}
          onViewChange={setView}
        />

        <div className="flex flex-1 overflow-hidden">
          {/* Sidebar */}
          <aside
            className="flex w-[340px] shrink-0 flex-col border-r bg-card"
            // The text editor writes in the email's fonts.
            style={{
              ["--email-body-font" as string]: fonts.body,
              ["--email-heading-font" as string]: fonts.heading,
            }}
          >
            <div className="flex border-b" role="tablist">
              {TABS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={tab === t.id}
                  onClick={() => setTab(t.id)}
                  className={cn(
                    "flex-1 border-b-2 py-2.5 text-sm transition-colors",
                    tab === t.id
                      ? "border-foreground font-medium text-foreground"
                      : "border-transparent text-muted-foreground hover:text-foreground",
                  )}
                >
                  {t.label}
                </button>
              ))}
            </div>
            <div className="flex-1 overflow-y-auto p-4">
              {tab === "add" && <AddPanel onAdd={(type) => add(type)} />}
              {tab === "edit" &&
                (selected ? (
                  <BlockSettings
                    key={selected.id}
                    block={selected}
                    onChange={(patch) => b.updateBlock(selected.id, patch)}
                    storeId={b.campaign.storeId}
                    settings={content.settings}
                  />
                ) : (
                  <p className="text-sm text-muted-foreground">
                    Click a block in the email to change it.
                  </p>
                ))}
              {tab === "email" && (
                <EmailSettingsPanel
                  settings={content.settings}
                  fonts={fonts}
                  onChange={b.updateSettings}
                />
              )}
            </div>
          </aside>

          {/* Canvas or preview */}
          <main className="flex-1 overflow-y-auto">
            {view === "edit" ? (
              <EmailCanvas
                content={content}
                sender={b.sender}
                storeName={storeName}
                fonts={fonts}
                selectedId={b.selectedId}
                onSelect={select}
                mobile={mobile}
                dropIndex={dragging ? dropIndex : null}
                dragActive={!!dragging}
                flashId={flashId}
                onMove={b.moveBlock}
                onDuplicate={b.duplicateBlock}
                onRemove={b.removeBlock}
              />
            ) : (
              <div className="px-4 py-8">
                <PreviewFrame
                  html={preview.data?.html}
                  mobile={mobile}
                  isLoading={preview.isFetching}
                  error={
                    preview.isError ? getApiErrorMessage(preview.error) : null
                  }
                  missingProducts={preview.data?.missingProducts.length ?? 0}
                />
              </div>
            )}
          </main>
        </div>
      </div>

      <DragOverlay dropAnimation={fadeOut} modifiers={[besidePointer]}>
        {dragging?.kind === "palette" ? (
          <PaletteDragChip type={dragging.type} />
        ) : draggedBlock && dragging?.kind === "block" ? (
          <BlockGhost
            block={draggedBlock}
            settings={content.settings}
            fonts={fonts}
            sender={b.sender}
            mobile={mobile}
            height={dragging.height}
          />
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}
