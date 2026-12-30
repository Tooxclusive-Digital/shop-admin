"use client";

import * as React from "react";
import { DraftState } from "../types/customiser.type";
import {
  LabeledInput,
  LabeledSwitch,
  MoreOptions,
  Panel,
  useFieldFocus,
} from "../helpers/helpers";
import { ResolvedStorefrontConfig } from "../types/storefront-config.types";
import { useAutosaveDraft } from "../context/autosave-context";
import { LinkField } from "./link-field";
import { NavItemsEditor } from "./nav-items-editor";
import { isBalogun, isBookingTheme } from "./theme-parts";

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
  // Suku and Asiko have no bar of their own; messages from Announcements
  // still show above their header.
  const hasBar = !isBookingTheme(resolved.meta?.themeKey);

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

  const setPlace = (changes: Partial<DraftState["headerPlace"]>) => {
    const place = { ...draft.headerPlace, ...changes };
    setDraft((d) => ({ ...d, headerPlace: place }));
    autosave(
      { ui: { account: { headerNav: { place } } } },
      { debounceMs: 800 },
    );
  };

  return (
    <div className="mb-10 space-y-6">
      {hasBar ? (
        <Panel>
          <LabeledSwitch
            label="Message at the very top"
            description="A message from Offers and popups takes its place while it runs."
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
                { debounceMs: 500 },
              );
            }}
          />

          <LabeledInput
            label="The message"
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
                { debounceMs: 800 },
              );
            }}
            disabled={!draft.announcementEnabled}
            placeholder="e.g. Free delivery in Lagos this week"
            fieldId="header.announcementText"
            onFocusField={onFocusField}
            onBlurField={onBlurField}
          />
        </Panel>
      ) : null}

      {isBalogun(resolved.meta?.themeKey) ? (
        <Panel
          title="Beside the search"
          description="A short line in the header, such as where you deliver."
        >
          <LabeledInput
            label="Text"
            value={draft.headerPlace.text}
            placeholder="Deliver to Lagos"
            onChange={(v) => setPlace({ text: v })}
            fieldId="header.place"
            onFocusField={onFocusField}
            onBlurField={onBlurField}
          />
          <LinkField
            hint="Your delivery policy or your stores page works well."
            clearable
            value={draft.headerPlace.href}
            disabled={!draft.headerPlace.text.trim()}
            onChange={(v) => setPlace({ href: v })}
          />
          <LabeledSwitch
            label="Light background behind the logo"
            description="Turn it off if your logo already shows well on your main color."
            checked={draft.headerLogoPlate}
            onCheckedChange={(v) => {
              setDraft((d) => ({ ...d, headerLogoPlate: v }));
              autosave(
                { ui: { account: { headerNav: { logoPlate: v } } } },
                { debounceMs: 300 },
              );
            }}
          />
        </Panel>
      ) : null}
      <Panel title="Links in your menu" description="Home is always there.">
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
          label="About us"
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

      <MoreOptions>
        <LabeledSwitch
          label="Show the menu"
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
              { debounceMs: 500 },
            );
          }}
        />

        <LabeledSwitch
          label="Show the wishlist heart"
          checked={draft.wishlistEnabled}
          onCheckedChange={(v) => {
            setDraft((d) => ({ ...d, wishlistEnabled: v }));

            // Saves deep-merge into the stored override, so sending just
            // the flag is enough. (This used to send only nav.enabled,
            // which left the wishlist setting unsaved.)
            autosave(
              { header: { nav: { icons: { wishlist: v } } } },
              { debounceMs: 500 },
            );
          }}
        />

        <LabeledSwitch
          label="Let shoppers pick a currency"
          description={currencySelectorNote}
          checked={draft.currencySelectorEnabled && currencySelectorAvailable}
          disabled={!currencySelectorAvailable}
          onCheckedChange={(v) => {
            setDraft((d) => ({ ...d, currencySelectorEnabled: v }));
            autosave(
              { header: { nav: { icons: { currency: v } } } },
              { debounceMs: 500 },
            );
          }}
        />
      </MoreOptions>
    </div>
  );
}
