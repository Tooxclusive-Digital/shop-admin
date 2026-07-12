/* eslint-disable react-hooks/set-state-in-effect */
// CustomiserClient.tsx
"use client";

import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { useStorefrontResolvedConfig } from "../../core/hooks/use-storefront-config";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useSession } from "next-auth/react";
import {
  CustomiserSidebar,
  CustomiserSidebarMobile,
  StorefrontSectionId,
} from "./customiser-sidebar";
import { CustomiserTopBar } from "./customiser-topbar";
import { useEffect, useState } from "react";
import { SectionPreview } from "./section-preview";
import { ResolvedStorefrontConfig } from "../types/storefront-config.types";
import { AutosaveProvider } from "../context/autosave-context";
import type { DraftState, PreviewBreakpoint } from "../types/customiser.type";
import { buildDraft } from "../draft/build-draft";

export function CustomiserClient() {
  const axios = useAxiosAuth();
  const { activeStoreId } = useStoreScope();
  const { data: session } = useSession();
  const [active, setActive] = useState<StorefrontSectionId>("appearance");
  const [breakpoint, setBreakpoint] = useState<PreviewBreakpoint>("desktop");

  // NEW: mobile editor sheet control
  const [editorOpen, setEditorOpen] = useState(false);

  const storeId = activeStoreId ?? "";
  const enabled = !!session?.backendTokens?.accessToken && !!storeId;

  const { data, isLoading, error } = useStorefrontResolvedConfig(
    session,
    axios,
    storeId,
  );

  const resolved = data as ResolvedStorefrontConfig | undefined;
  const [draft, setDraft] = useState<DraftState | null>(null);

  useEffect(() => {
    if (!resolved) return;
    setDraft(buildDraft(resolved));
  }, [resolved]);

  useEffect(() => {
    if (!resolved || !draft) return;

    const menu = draft.headerMenu ?? resolved.ui.headerMenu;

    const aboutVisible =
      !!menu?.about && Array.isArray(resolved.pages?.about?.sections);
    const contactVisible =
      !!menu?.contact && Array.isArray(resolved.pages?.contact?.sections);

    if (active === "about" && !aboutVisible) setActive("appearance");
    if (active === "contact" && !contactVisible) setActive("appearance");
  }, [active, draft, resolved]);

  // NEW: section select handler for mobile -> open editor
  const handleSelectMobile = (id: StorefrontSectionId) => {
    setActive(id);
    setEditorOpen(true);
  };

  if (!enabled) return <div className="p-6">Select a store to continue.</div>;
  if (isLoading) return <div className="p-6">Loading preview…</div>;
  if (error || !resolved)
    return <div className="p-6">Failed to load preview</div>;
  if (!draft) return <div className="p-6">Preparing editor…</div>;

  return (
    <AutosaveProvider session={session} axios={axios} storeId={storeId}>
      <div className="flex h-screen w-full flex-col overflow-hidden bg-muted">
        {/* Unified top bar */}
        <CustomiserTopBar
          section={active}
          storeId={resolved.store.id}
          breakpoint={breakpoint}
          onBreakpointChange={setBreakpoint}
        />

        {/* Mobile section switcher */}
        <div className="md:hidden">
          <CustomiserSidebarMobile
            active={active}
            onSelect={handleSelectMobile} // <-- open editor on select
            resolved={resolved}
            headerMenu={draft.headerMenu}
          />
        </div>

        <div className="flex flex-1 overflow-hidden">
          {/* Desktop sidebar */}
          <CustomiserSidebar
            active={active}
            onSelect={setActive}
            resolved={resolved}
            headerMenu={draft.headerMenu}
          />

          {/* Preview */}
          <main className="flex-1 overflow-hidden">
            <SectionPreview
              section={active}
              resolved={resolved}
              draft={draft}
              setDraft={setDraft}
              editorOpen={editorOpen} // NEW
              setEditorOpen={setEditorOpen} // NEW
              breakpoint={breakpoint}
            />
          </main>
        </div>
      </div>
    </AutosaveProvider>
  );
}
