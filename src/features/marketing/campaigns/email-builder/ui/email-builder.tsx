"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  pointerWithin,
  useSensor,
  useSensors,
  type CollisionDetection,
  type DragEndEvent,
  type DragMoveEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { Loader2 } from "lucide-react";
import { getApiErrorMessage } from "@/shared/lib/get-api-error-message";
import { cn } from "@/lib/utils";
import type { BlockType, EmailBlock } from "../content";
import { useEmailBuilder, useEmailPreview } from "../use-email-builder";
import { useAccessibleStores } from "@/features/settings/stores/core/hooks/use-accessible-stores";
import { BlockSettings } from "./block-settings";
import { EMAIL_TEXT_CSS } from "./block-view";
import { BuilderTopBar, type BuilderView } from "./builder-topbar";
import { CANVAS_ID, EmailCanvas } from "./email-canvas";
import { PreviewFrame } from "./preview-frame";
import {
  AddPanel,
  EmailSettingsPanel,
  PALETTE_PREFIX,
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

/**
 * Pointer position for palette drags (blocks or the canvas under it);
 * nearest block for moving blocks.
 */
const collisions: CollisionDetection = (args) => {
  if (String(args.active.id).startsWith(PALETTE_PREFIX)) {
    const hits = pointerWithin(args);
    const blocks = hits.filter((h) => h.id !== CANVAS_ID);
    return blocks.length ? blocks : hits;
  }
  return closestCenter({
    ...args,
    droppableContainers: args.droppableContainers.filter(
      (c) => c.id !== CANVAS_ID,
    ),
  });
};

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
  const [dragType, setDragType] = useState<BlockType | null>(null);
  const [dropIndex, setDropIndex] = useState<number | null>(null);

  const editable =
    b.campaign?.status === "draft" || b.campaign?.status === "scheduled";

  // Sent emails can't change: show the campaign instead.
  useEffect(() => {
    if (b.campaign && !editable) {
      router.replace(`/marketing/campaigns/${campaignId}`);
    }
  }, [b.campaign, editable, router, campaignId]);

  const preview = useEmailPreview(
    b.campaign?.storeId,
    b.content,
    { subject: b.campaign?.subject, previewText: b.campaign?.previewText },
    view === "preview",
  );

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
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

  const onDragStart = (e: DragStartEvent) => {
    const data = e.active.data.current as
      { from: "palette"; type: BlockType } | undefined;
    if (data?.from === "palette") setDragType(data.type);
  };

  const onDragMove = (e: DragMoveEvent) => {
    if (!dragType) return;
    const next = landingIndex(e);
    if (next !== dropIndex) setDropIndex(next);
  };

  const onDragEnd = (e: DragEndEvent) => {
    if (dragType) {
      const at = landingIndex(e);
      if (at !== null) add(dragType, at);
    } else if (e.over && e.active.id !== e.over.id) {
      const from = blocks.findIndex((x) => x.id === e.active.id);
      const to = blocks.findIndex((x) => x.id === e.over!.id);
      if (from >= 0 && to >= 0) b.moveBlock(from, to);
    }
    setDragType(null);
    setDropIndex(null);
  };

  const onDragCancel = () => {
    setDragType(null);
    setDropIndex(null);
  };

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
          <aside className="flex w-80 shrink-0 flex-col border-r bg-card">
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
                selectedId={b.selectedId}
                onSelect={select}
                mobile={mobile}
                dropIndex={dragType ? dropIndex : null}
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

      <DragOverlay dropAnimation={null}>
        {dragType ? <PaletteDragChip type={dragType} /> : null}
      </DragOverlay>
    </DndContext>
  );
}
