// section-preview.tsx
/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import * as React from "react";
import { DndProvider } from "react-dnd";
import { HTML5Backend } from "react-dnd-html5-backend";
import type { StorefrontSectionId } from "./customiser-sidebar";
import GeneralPreview from "../previews/general-preview";
import { EditorPanel } from "../editor/editor-panel";
import type { ResolvedStorefrontConfig } from "../types/storefront-config.types";
import { hexToHslParts, pickForegroundForHex } from "../helpers/color";
import type { DraftState, PreviewBreakpoint } from "../types/customiser.type";
import { AboutPreview } from "../previews/about-preview";
import { PreviewShell } from "../previews/preview-shell";
import { GoogleSerpPreview } from "../previews/google-serp-preview";
import { useLiveStoreUrl } from "../hooks/use-live-store-url";
import { useAutosaveDraft } from "../context/autosave-context";
import { Button } from "@/shared/ui/button";
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetTrigger,
} from "@/shared/ui/sheet";
import { SlidersHorizontal } from "lucide-react";

const RAIL_KINDS = ["latestProducts", "onSaleProducts", "bestSellersProducts"];

export function SectionPreview({
  section,
  resolved,
  draft,
  setDraft,
  editorOpen,
  setEditorOpen,
  breakpoint = "desktop",
}: {
  section: StorefrontSectionId;
  resolved: ResolvedStorefrontConfig;
  draft: DraftState;
  setDraft: React.Dispatch<React.SetStateAction<DraftState | null>>;
  editorOpen: boolean;
  setEditorOpen: (open: boolean) => void;
  breakpoint?: PreviewBreakpoint;
}) {
  const storeName = resolved?.store?.name ?? "Store";
  const logoUrl = resolved?.theme?.assets?.logoUrl ?? "";
  const topBar = resolved?.header?.topBar;
  const headerItems = resolved?.header?.nav?.items ?? [];
  const navEnabled = !!resolved?.header?.nav?.enabled;
  const hero = resolved?.pages?.home?.hero;
  const homeSections = resolved?.pages?.home?.sections ?? [];
  const footer = resolved?.footer;
  const seo = resolved?.seo;
  const { url: liveStoreUrl } = useLiveStoreUrl(resolved?.store?.id);
  const previewDomain = liveStoreUrl
    ? liveStoreUrl.replace(/^https?:\/\//, "")
    : "yourstore.com";

  const { autosave } = useAutosaveDraft();
  const rawHomeSections = resolved?.pages?.home?.sections;

  const commitRailSections = React.useCallback(
    (next: any[]) => {
      autosave(
        { pages: { home: { sections: next } } },
        { debounceMs: 0 }
      );
    },
    [autosave]
  );

  const handleReorderRails = React.useCallback(
    (order: string[]) => {
      const current: any[] = Array.isArray(rawHomeSections)
        ? rawHomeSections
        : [];
      const railsByType = new Map(
        current.filter((s) => RAIL_KINDS.includes(s?.type)).map((s) => [s.type, s])
      );
      // `order` is the full new list of active rail types, in position
      // order. It may include a type that was previously inactive (dragged
      // in from the palette) — that one gets enabled: true here too. Any
      // rail kind not in `order` is implicitly deactivated.
      let cursor = 0;
      const next = current.map((s) => {
        if (!RAIL_KINDS.includes(s?.type)) return s;
        if (!order.includes(s.type)) return { ...s, enabled: false };
        const type = order[cursor++];
        const base = railsByType.get(type) ?? { type };
        return { ...base, enabled: true };
      });
      commitRailSections(next);

      setDraft((d) => {
        if (!d) return d;
        const patch: Record<string, any> = {};
        for (const type of RAIL_KINDS) {
          patch[type] = {
            ...d.homeSectionsDraft?.[type],
            enabled: order.includes(type),
          };
        }
        return {
          ...d,
          homeSectionsDraft: { ...d.homeSectionsDraft, ...patch },
        };
      });
    },
    [rawHomeSections, commitRailSections, setDraft]
  );

  const handleRemoveRail = React.useCallback(
    (railType: string) => {
      const current: any[] = Array.isArray(rawHomeSections)
        ? rawHomeSections
        : [];
      const next = current.map((s) =>
        s?.type === railType ? { ...s, enabled: false } : s
      );
      commitRailSections(next);
      setDraft((d) => {
        if (!d) return d;
        return {
          ...d,
          homeSectionsDraft: {
            ...d.homeSectionsDraft,
            [railType]: { ...d.homeSectionsDraft?.[railType], enabled: false },
          },
        };
      });
    },
    [rawHomeSections, commitRailSections, setDraft]
  );

  const primaryHex =
    (draft.primaryColor as any) ||
    resolved?.theme?.colors?.light?.primary ||
    "#000000";

  const primaryHsl = hexToHslParts(primaryHex);
  const primaryFg = pickForegroundForHex(primaryHex);

  const previewSeoTitle =
    section === "seo" ? draft.seoTitle : (seo?.title ?? "");
  const previewSeoDescription =
    section === "seo" ? draft.seoDescription : (seo?.description ?? "");

  const previewFavicon = draft.seoFaviconPng ?? resolved?.seo?.favicon.png;

  const previewThemeVars = primaryHsl
    ? ({
        ["--preview-primary" as any]: primaryHsl,
        ["--preview-primary-foreground" as any]: primaryFg,
      } as React.CSSProperties)
    : undefined;

  const body =
    section === "about" ? (
      <AboutPreview resolved={resolved} draft={draft} breakpoint={breakpoint} />
    ) : (
      <GeneralPreview
        section={section}
        draft={draft}
        hero={hero}
        homeSections={homeSections}
        breakpoint={breakpoint}
        onReorderRails={handleReorderRails}
        onRemoveRail={handleRemoveRail}
      />
    );

  const seoCard = (
    <GoogleSerpPreview
      active={section === "seo"}
      siteName={storeName}
      canonicalBaseUrl={previewDomain}
      title={previewSeoTitle}
      description={
        previewSeoDescription ||
        "Discover our range of products designed to make your life better. Shop now for great deals and fast shipping."
      }
      previewFavicon={previewFavicon}
      focusedField={draft.focusedField}
    />
  );

  const editor = (
    <EditorPanel
      section={section}
      resolved={resolved}
      draft={draft}
      setDraft={(updater) => {
        setDraft((prev) => {
          if (!prev) return prev;
          return typeof updater === "function"
            ? (updater as any)(prev)
            : updater;
        });
      }}
    />
  );

  return (
    <DndProvider backend={HTML5Backend}>
      <div className="h-full w-full">
        {/* DESKTOP: split */}
        <div className="hidden md:grid h-full w-full grid-cols-12">
          {editor}

          <PreviewShell
            section={section}
            draft={draft}
            storeName={storeName}
            logoUrl={logoUrl}
            topBar={topBar}
            headerItems={headerItems}
            footer={footer}
            previewThemeVars={previewThemeVars}
            wishlistEnabled={!!draft.wishlistEnabled}
            navEnabled={navEnabled}
            seoCard={seoCard}
            breakpoint={breakpoint}
          >
            {body}
          </PreviewShell>
        </div>

        {/* MOBILE: preview first + bottom sheet editor */}
        <div className="md:hidden h-full w-full flex flex-col">
          {/* Top bar */}
          <div className="sticky top-0 z-40 border-b bg-white/95 backdrop-blur">
            <div className="flex items-center justify-end px-3 py-2">
              <Sheet open={editorOpen} onOpenChange={setEditorOpen}>
                <SheetTrigger asChild>
                  <Button
                    variant="clean"
                    className="h-9 w-9"
                    aria-label={editorOpen ? "Close editor" : "Open editor"}
                  >
                    <SlidersHorizontal className="h-4 w-4" />
                  </Button>
                </SheetTrigger>

                <SheetTitle className="sr-only">Edit section</SheetTitle>

                <SheetContent
                  side="bottom"
                  className={[
                    "p-0",
                    "h-[clamp(22rem,85dvh,44rem)]",
                    "pb-[calc(env(safe-area-inset-bottom)+0px)]",
                    "bg-white",
                  ].join(" ")}
                >
                  <div className="px-4 pt-3">
                    <div className="mx-auto h-1.5 w-10 rounded-full bg-muted" />
                  </div>

                  <div className="h-full pt-8">
                    <div className="h-full overflow-auto px-0">{editor}</div>
                  </div>
                </SheetContent>
              </Sheet>
            </div>
          </div>

          {/* Preview */}
          <div className="flex-1 overflow-auto">
            <PreviewShell
              section={section}
              draft={draft}
              storeName={storeName}
              logoUrl={logoUrl}
              topBar={topBar}
              headerItems={headerItems}
              footer={footer}
              previewThemeVars={previewThemeVars}
              wishlistEnabled={!!draft.wishlistEnabled}
              navEnabled={navEnabled}
              seoCard={seoCard}
            >
              {body}
            </PreviewShell>
          </div>
        </div>
      </div>
    </DndProvider>
  );
}
