"use client";

import * as React from "react";
import { DraftState } from "../types/customiser.type";
import {
  LabeledInput,
  LabeledSwitch,
  Panel,
  useFieldFocus,
} from "../helpers/helpers";
import { ResolvedStorefrontConfig } from "../types/storefront-config.types";
import { useAutosaveDraft } from "../context/autosave-context";
import { NavItemsEditor } from "./nav-items-editor";

export function HeaderEditor({
  resolved,
  draft,
  setDraft,
}: {
  resolved: ResolvedStorefrontConfig;
  draft: DraftState;
  setDraft: React.Dispatch<React.SetStateAction<DraftState>>;
}) {
  const { autosave } = useAutosaveDraft();
  const { onFocusField, onBlurField } = useFieldFocus(setDraft);

  // Mirrors the storefront's rule (client: buildDisplayCurrency): the
  // selector needs currencies chosen in Store settings and a theme with a
  // slot for it. lsahome has none.
  const hasDisplayCurrencies =
    (resolved.store.displayCurrencies?.length ?? 0) > 0;
  const themeHasSelector = resolved.meta?.themeKey !== "lsahome";
  const currencySelectorAvailable = hasDisplayCurrencies && themeHasSelector;
  const currencySelectorNote = !themeHasSelector
    ? "Not available in this theme."
    : !hasDisplayCurrencies
      ? "Choose currencies in Store settings first."
      : "Lets shoppers view prices in their currency. Checkout stays in yours.";

  return (
    <div className="mb-10 space-y-6">
      <Panel
        title="Header"
        description="Your top announcement bar, navigation, and menu links."
      >
        <LabeledSwitch
          label="Show announcement bar"
          description="While a top bar message in Announcements runs, it takes this bar’s place."
          checked={draft.announcementEnabled}
          onCheckedChange={(v) => {
            const nav = resolved.header.nav;

            setDraft((d) => ({ ...d, announcementEnabled: v }));

            autosave(
              {
                header: {
                  topBar: { enabled: v },
                  nav: {
                    enabled: nav.enabled,
                    items: nav.items,
                    icons: nav.icons,
                  },
                },
              },
              { debounceMs: 500 }
            );
          }}
        />

        <LabeledInput
          label="Announcement text"
          value={draft.announcementText}
          onChange={(v) => {
            const nav = resolved.header.nav;
            setDraft((d) => ({ ...d, announcementText: v }));
            autosave(
              {
                header: {
                  topBar: { slides: [{ text: v }] },
                  nav: {
                    enabled: nav.enabled,
                    items: nav.items,
                    icons: nav.icons,
                  },
                },
              },
              { debounceMs: 800 }
            );
          }}
          disabled={!draft.announcementEnabled}
          placeholder="e.g. Free shipping on orders over £50"
          fieldId="header.announcementText"
          onFocusField={onFocusField}
          onBlurField={onBlurField}
        />

        <LabeledSwitch
          label="Show navigation"
          checked={resolved.header.nav.enabled}
          onCheckedChange={(v) => {
            autosave(
              {
                header: {
                  nav: {
                    enabled: v,
                    icons: resolved.header.nav.icons, // ✅ preserve wishlist
                  },
                },
              },
              { debounceMs: 500 }
            );
          }}
        />

        <LabeledSwitch
          label="Show wishlist icon"
          checked={draft.wishlistEnabled}
          onCheckedChange={(v) => {
            setDraft((d) => ({ ...d, wishlistEnabled: v }));

            // Saves deep-merge into the stored override, so sending just
            // the flag is enough. (This used to send only nav.enabled,
            // which left the wishlist setting unsaved.)
            autosave(
              { header: { nav: { icons: { wishlist: v } } } },
              { debounceMs: 500 }
            );
          }}
        />

        <LabeledSwitch
          label="Show currency selector"
          description={currencySelectorNote}
          checked={draft.currencySelectorEnabled && currencySelectorAvailable}
          disabled={!currencySelectorAvailable}
          onCheckedChange={(v) => {
            setDraft((d) => ({ ...d, currencySelectorEnabled: v }));
            autosave(
              { header: { nav: { icons: { currency: v } } } },
              { debounceMs: 500 }
            );
          }}
        />

        <div className="text-xs font-medium pt-2">Menu links</div>
        <div className="text-[12px] text-muted-foreground">
          Home is always shown.
        </div>

        <LabeledSwitch
          label="Shop"
          checked={draft.headerMenu.shop}
          onCheckedChange={(v) => {
            const next = {
              ...draft.headerMenu,
              shop: v,
            };

            setDraft((d) => ({
              ...d,
              headerMenu: next,
            }));

            autosave({ ui: { headerMenu: next } }, { debounceMs: 500 });
          }}
        />

        <LabeledSwitch
          label="About"
          checked={draft.headerMenu.about}
          onCheckedChange={(v) => {
            const next = {
              ...draft.headerMenu,
              about: v,
            };

            setDraft((d) => ({
              ...d,
              headerMenu: next,
            }));

            autosave({ ui: { headerMenu: next } }, { debounceMs: 500 });
          }}
        />

        <LabeledSwitch
          label="Contact"
          checked={draft.headerMenu.contact}
          onCheckedChange={(v) => {
            const next = {
              ...draft.headerMenu,
              contact: v,
            };

            setDraft((d) => ({
              ...d,
              headerMenu: next,
            }));

            autosave({ ui: { headerMenu: next } }, { debounceMs: 500 });
          }}
        />

        <LabeledSwitch
          label="Blog"
          checked={draft.headerMenu.blog}
          onCheckedChange={(v) => {
            const next = {
              ...draft.headerMenu,
              blog: v,
            };

            setDraft((d) => ({
              ...d,
              headerMenu: next,
            }));

            autosave({ ui: { headerMenu: next } }, { debounceMs: 500 });
          }}
        />
      </Panel>

      <NavItemsEditor
        items={draft.headerItemsOverride ?? resolved.header.nav.items ?? []}
        headerMenu={draft.headerMenu}
        onChange={(next) => {
          // Structural change — mirror it into the draft so the preview
          // updates on the spot instead of after the autosave round-trip.
          setDraft((d) => ({ ...d, headerItemsOverride: next }));

          autosave(
            {
              header: {
                nav: {
                  // enabled/icons round-trip here for the same reason the
                  // switches above do it — the backend replaces `nav`
                  // rather than deep-merging it.
                  enabled: resolved.header.nav.enabled,
                  icons: resolved.header.nav.icons,
                  items: next,
                },
              },
            },
            { debounceMs: 500 },
          );
        }}
      />
    </div>
  );
}
