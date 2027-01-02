/* eslint-disable react-hooks/set-state-in-effect */
"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSession } from "next-auth/react";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { usePersistedState } from "@/shared/hooks/use-persisted-state";
import { Button } from "@/shared/ui/button";
import { Sheet, SheetContent, SheetTitle } from "@/shared/ui/sheet";
import { useBookingsEnabled } from "@/features/subscription/hooks/use-plan-feature";
import { useStorefrontResolvedConfig } from "../../core/hooks/use-storefront-config";
import { useStoreThemeStatus } from "../../core/hooks/use-storefront-overrides";
import { AutosaveProvider } from "../context/autosave-context";
import { EditingProvider, type HomePart } from "../context/editing-context";
import { buildDraft } from "../draft/build-draft";
import { EditorPanel } from "../editor/editor-panel";
import { isBalogun } from "../editor/theme-parts";
import { readableOn } from "../helpers/color";
import { groupOf, HERO, HERO_NAME, homeRows } from "../helpers/home-parts";
import { isPage, useShopPath } from "../hooks/use-shop-path";
import { useWide } from "../hooks/use-wide";
import type { DraftState, PreviewBreakpoint } from "../types/customiser.type";
import type { ResolvedStorefrontConfig } from "../types/storefront-config.types";
import {
  CustomiserNav,
  hasSection,
  sectionLabel,
  type StorefrontSectionId,
} from "./customiser-nav";
import { CustomiserTopBar } from "./customiser-topbar";
import { FirstTime } from "./first-time";
import { SectionPreview } from "./section-preview";
import { ShopFrame, type ShopHandle } from "./shop-frame";

export function CustomiserClient() {
  const axios = useAxiosAuth();
  const { activeStoreId } = useStoreScope();
  const { data: session } = useSession();
  const storeId = activeStoreId ?? "";
  const enabled = !!session?.backendTokens?.accessToken && !!storeId;

  const { data, isLoading } = useStorefrontResolvedConfig(
    session,
    axios,
    storeId,
  );
  const status = useStoreThemeStatus(session, axios, storeId);
  const [ownWay, setOwnWay] = usePersistedState(
    `customiser-own-way:${storeId}`,
    false,
  );

  const resolved = data as ResolvedStorefrontConfig | undefined;
  const [draft, setDraft] = useState<DraftState | null>(null);
  // Decided once, when the customiser opens: opening the shop at the end of
  // it shouldn't pull the page away.
  const [first, setFirst] = useState<{ storeId: string; is: boolean }>();

  // Seed the draft ONCE per store, from whatever `resolved` first arrives
  // as. Every autosave already invalidates+refetches `resolved`, but
  // rebuilding `draft` from that refetch would clobber whatever the
  // merchant is mid-editing, or even the change that was just saved if the
  // resolved-config read lags a beat behind the write. `draft` is
  // local-authoritative after the initial seed.
  const seededStoreIdRef = useRef<string | null>(null);
  useEffect(() => {
    if (!resolved) return;
    if (seededStoreIdRef.current === storeId) return;
    seededStoreIdRef.current = storeId;
    setDraft(buildDraft(resolved));
  }, [resolved, storeId]);

  const opened = status.data?.published.exists;
  useEffect(() => {
    if (status.isLoading) return;
    setFirst((now) =>
      now?.storeId === storeId ? now : { storeId, is: opened === false },
    );
  }, [status.isLoading, opened, storeId]);

  if (!enabled) return <div className="p-6">Select a store to continue.</div>;
  if (isLoading || first?.storeId !== storeId)
    return <div className="p-6">Opening your website…</div>;
  // A re-read that fails leaves what is open as it is.
  if (!resolved)
    return (
      <div className="p-6">
        Your website couldn&apos;t be opened. Refresh the page to try again.
      </div>
    );
  if (!draft) return <div className="p-6">Opening your website…</div>;

  return (
    <AutosaveProvider session={session} axios={axios} storeId={storeId}>
      <Customiser
        key={storeId}
        resolved={resolved}
        draft={draft}
        setDraft={setDraft}
        firstTime={first.is && !ownWay}
        onOwnWay={() => setOwnWay(true)}
      />
    </AutosaveProvider>
  );
}

function Customiser({
  resolved,
  draft,
  setDraft,
  firstTime,
  onOwnWay,
}: {
  resolved: ResolvedStorefrontConfig;
  draft: DraftState;
  setDraft: React.Dispatch<React.SetStateAction<DraftState | null>>;
  firstTime: boolean;
  onOwnWay: () => void;
}) {
  const storeId = resolved.store.id;
  const themeKey = resolved.meta?.themeKey;
  const wide = useWide();
  const { bookingsEnabled } = useBookingsEnabled();
  const [active, setActive] = useState<StorefrontSectionId>("homepage");
  // The page the shop is on. What is on every page is changed on whichever
  // one is open.
  const [page, setPage] = useState<StorefrontSectionId>("homepage");
  const [homePart, setHomePartState] = useState<HomePart | null>(null);
  const [picked, setPicked] = useState<{
    part: string | null;
    /** Picked on the shop itself, so it is in view already. */
    onShop?: boolean;
  }>({ part: null });
  const [breakpoint, setBreakpoint] = useState<PreviewBreakpoint>("desktop");
  /** On a phone the editor slides up over part of the shop. */
  const [editorOpen, setEditorOpen] = useState(false);
  const [pagesOpen, setPagesOpen] = useState(false);
  const shop = useRef<ShopHandle>(null);
  const path = useShopPath(page, storeId);

  const headerMenu = draft.headerMenu ?? resolved.ui.headerMenu;
  const has = (id: StorefrontSectionId) =>
    hasSection(id, { resolved, headerMenu, bookingsEnabled });
  // Switched off in the menu while it was open.
  const section = has(active) ? active : "homepage";

  const select = (id: StorefrontSectionId) => {
    setActive(id);
    if (isPage(id)) setPage(id);
    setHomePartState(null);
    setPicked({ part: id === "header" || id === "footer" ? id : null });
    setPagesOpen(false);
    setEditorOpen(true);
  };

  const setHomePart = useCallback((next: HomePart | null) => {
    setHomePartState(next);
    setPicked({ part: next?.part ?? null });
  }, []);

  const pick = (part: string) => {
    const [where, , type] = part.split(":");
    setPicked({ part, onShop: true });
    setEditorOpen(true);
    if (where === "header" || where === "footer" || where === "announcements") {
      setActive(where);
      setHomePartState(null);
    } else if (where === HERO) {
      setActive("homepage");
      setHomePartState({ group: HERO, part });
    } else if (where === "home" && type) {
      setActive("homepage");
      setHomePartState({ group: groupOf(type), part });
    } else if (where === "homeContact") {
      // Its details are the Contact page's; without one, the footer's.
      setActive(has("contact") ? "contact" : "footer");
      setHomePartState(null);
    } else {
      setActive(page);
      setHomePartState(null);
    }
  };

  const homeSections =
    draft.homeSectionsOverride ?? resolved.pages?.home?.sections;
  const names = useMemo(() => {
    const rows = homeRows(
      Array.isArray(homeSections) ? homeSections : [],
      themeKey,
      bookingsEnabled,
    );
    return {
      ...Object.fromEntries(rows.map((r) => [r.part, r.name])),
      [HERO]: HERO_NAME,
      header: sectionLabel("header"),
      footer: sectionLabel("footer"),
      announcements: sectionLabel("announcements"),
      homeContact: "Contact details",
      page: sectionLabel(page),
    } as Record<string, string>;
  }, [homeSections, themeKey, bookingsEnabled, page]);

  // Shown on the shop as they are chosen; saving takes a moment longer.
  const [savedColours] = useState({
    primary: draft.primaryColor,
    accent: draft.accentColor,
  });
  const colours = useMemo(() => {
    const next: Record<string, string> = {};
    const onPrimary = readableOn(draft.primaryColor ?? "");
    const onAccent = readableOn(draft.accentColor ?? "");
    if (draft.primaryColor !== savedColours.primary && onPrimary) {
      next["--primary"] = draft.primaryColor;
      if (isBalogun(themeKey)) next["--primary-foreground"] = onPrimary;
    }
    if (draft.accentColor !== savedColours.accent && onAccent) {
      next["--accent"] = draft.accentColor;
      next["--accent-foreground"] = onAccent;
    }
    return Object.keys(next).length ? next : null;
  }, [draft.primaryColor, draft.accentColor, savedColours, themeKey]);

  const changeWords = useCallback(
    (field: string, from: string, to: string) =>
      shop.current?.send({ type: "words", field, from, to }),
    [],
  );
  const editing = useMemo(
    () => ({
      homePart,
      setHomePart,
      whatsapp: draft.footerWhatsappPhone ?? "",
      changeWords,
    }),
    [homePart, setHomePart, draft.footerWhatsappPhone, changeWords],
  );

  const change: React.Dispatch<React.SetStateAction<DraftState>> = (next) =>
    setDraft((prev) =>
      !prev ? prev : typeof next === "function" ? next(prev) : next,
    );

  // A phone shows the shop as a phone does.
  const width = wide ? breakpoint : "mobile";
  const drawing = (
    <SectionPreview
      section={section}
      resolved={resolved}
      draft={draft}
      breakpoint={width}
    />
  );
  const frame = (onPick: (part: string) => void, tip = true) => (
    <ShopFrame
      storeId={storeId}
      path={path}
      part={picked.part}
      // On a phone the editor opens over the lower half of the shop.
      scroll={!picked.onShop || !wide}
      names={names}
      colours={colours}
      breakpoint={width}
      onPick={onPick}
      tip={tip}
      handle={shop}
      fallback={drawing}
    />
  );

  if (firstTime)
    return (
      <EditingProvider value={editing}>
        <FirstTime
          resolved={resolved}
          draft={draft}
          setDraft={change}
          onStep={(part) => setPicked({ part })}
          onOwnWay={() => {
            setPicked({ part: null });
            onOwnWay();
          }}
        >
          {(onPick) => frame(onPick, false)}
        </FirstTime>
      </EditingProvider>
    );

  // Google and popups aren't parts of a page: each has its own picture.
  const preview =
    section === "seo" || section === "announcements" ? (
      <div className="h-full overflow-auto">{drawing}</div>
    ) : (
      frame(pick)
    );
  const editor = (
    <EditorPanel
      section={section}
      resolved={resolved}
      draft={draft}
      setDraft={change}
    />
  );
  const nav = <CustomiserNav active={section} has={has} onSelect={select} />;

  return (
    <EditingProvider value={editing}>
      <div className="flex h-dvh w-full flex-col overflow-hidden bg-muted">
        <CustomiserTopBar
          title={resolved.store.name}
          place={sectionLabel(section)}
          storeId={storeId}
          // Home, for a product or category page with nothing to show.
          path={path ?? "/"}
          breakpoint={breakpoint}
          onBreakpointChange={setBreakpoint}
          onPages={() => setPagesOpen(true)}
        />

        {wide ? (
          <div className="flex min-h-0 flex-1">
            <div className="w-56 shrink-0 overflow-y-auto border-r bg-card lg:w-64">
              {nav}
            </div>
            <div className="w-[340px] shrink-0 overflow-y-auto border-r bg-card lg:w-[380px]">
              {editor}
            </div>
            <main
              className="min-w-0 flex-1 overflow-hidden"
              data-tour="customiser-preview"
            >
              {preview}
            </main>
          </div>
        ) : (
          <div className="flex min-h-0 flex-1 flex-col">
            {/* The shop keeps the space above the editor, so what is being
                changed stays in view. */}
            <main
              className="min-h-0 flex-1 overflow-hidden"
              data-tour="customiser-preview"
            >
              {preview}
            </main>
            {editorOpen ? (
              <section
                aria-label={sectionLabel(section)}
                className="relative flex h-[58dvh] shrink-0 animate-in flex-col rounded-t-2xl border-t bg-card shadow-lg duration-200 slide-in-from-bottom"
              >
                <Button
                  variant="ghost"
                  className="absolute top-2.5 right-2 z-10 bg-card text-primary"
                  onClick={() => {
                    setEditorOpen(false);
                    setPicked({ part: null });
                  }}
                >
                  Done
                </Button>
                <div className="min-h-0 flex-1 overflow-y-auto rounded-t-2xl pb-[env(safe-area-inset-bottom)]">
                  {editor}
                </div>
              </section>
            ) : null}
            <Sheet open={pagesOpen} onOpenChange={setPagesOpen}>
              <SheetContent
                side="bottom"
                className="max-h-[85dvh] gap-0 overflow-y-auto rounded-t-2xl"
              >
                <SheetTitle className="px-6 pt-5 text-lg">Pages</SheetTitle>
                {nav}
              </SheetContent>
            </Sheet>
          </div>
        )}
      </div>
    </EditingProvider>
  );
}
