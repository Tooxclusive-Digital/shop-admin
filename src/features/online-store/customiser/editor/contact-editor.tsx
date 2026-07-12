"use client";

/* eslint-disable @typescript-eslint/no-explicit-any */
import * as React from "react";
import type { DraftState } from "../types/customiser.type";
import type { ResolvedStorefrontConfig } from "../types/storefront-config.types";
import { LabeledInput, Panel } from "../helpers/helpers";
import { useAutosaveDraft } from "../context/autosave-context";

/**
 * Helpers
 */
function normalizeInstagramHandle(value: string) {
  return value
    .replace(/^https?:\/\/(www\.)?instagram\.com\//, "")
    .replace(/^@/, "@");
}

function instagramHrefFromHandle(handle: string) {
  const clean = handle.replace(/^@/, "");
  return clean ? `https://www.instagram.com/${clean}` : "";
}

function mapEmbedUrlFromAddress(address: string) {
  if (!address?.trim()) return "";
  return (
    "https://www.google.com/maps?q=" +
    encodeURIComponent(address) +
    "&output=embed"
  );
}

export function ContactEditor({
  resolved,
  draft,
  setDraft,
}: {
  resolved: ResolvedStorefrontConfig;
  draft: DraftState;
  setDraft: React.Dispatch<React.SetStateAction<DraftState>>;
}) {
  const { autosave } = useAutosaveDraft();

  function autosaveContact(overrides?: {
    phone?: string;
    email?: string;
    address?: string;
    instagram?: string;
  }) {
    const phone = overrides?.phone ?? draft.contactPhone;
    const email = overrides?.email ?? draft.contactEmail;
    const address = overrides?.address ?? draft.contactAddress;
    const instagram = overrides?.instagram ?? draft.contactInstagram;

    const nextInfo = {
      phone: phone ? [phone] : [],
      email: email ? [email] : [],
      address,
      social: instagram
        ? [
            {
              platform: "instagram",
              handle: normalizeInstagramHandle(instagram),
              href: instagramHrefFromHandle(instagram),
            },
          ]
        : [],
    };

    const prevSections = resolved?.pages?.contact?.sections ?? [];
    const nextSections = [...prevSections];

    if (nextSections[1]) {
      const prev = nextSections[1];

      nextSections[1] = {
        ...prev,
        info: nextInfo,
        layout: {
          ...(prev.layout ?? {}),
          map: {
            ...(prev.layout as any)?.map,
            embedUrl: mapEmbedUrlFromAddress(address),
          },
        },
      };
    }

    autosave(
      {
        pages: {
          ...resolved.pages,
          contact: {
            ...resolved.pages?.contact,
            sections: nextSections,
          },
        },
      },
      { debounceMs: 800 }
    );
  }

  return (
    <Panel
      title="Contact details"
      description="How customers can reach you. Used on the Contact page and map."
    >
      <LabeledInput
        label="Phone"
        value={draft.contactPhone}
        onChange={(v) => {
          setDraft((d) => ({ ...d, contactPhone: v }));
          autosaveContact({ phone: v });
        }}
        placeholder="+234 816 529 5314"
      />

      <LabeledInput
        label="Email"
        value={draft.contactEmail}
        onChange={(v) => {
          setDraft((d) => ({ ...d, contactEmail: v }));
          autosaveContact({ email: v });
        }}
        placeholder="info@yourcompany.com"
      />

      <LabeledInput
        label="Address"
        value={draft.contactAddress}
        onChange={(v) => {
          setDraft((d) => ({ ...d, contactAddress: v }));
          autosaveContact({ address: v });
        }}
        placeholder="Plot 8, Omorinre Johnson Street, Lekki Phase 1, Lagos"
      />

      <LabeledInput
        label="Instagram"
        value={draft.contactInstagram}
        onChange={(v) => {
          const normalized = normalizeInstagramHandle(v);
          setDraft((d) => ({
            ...d,
            contactInstagram: normalized,
          }));
          autosaveContact({ instagram: normalized });
        }}
        placeholder="@yourcompany"
      />
    </Panel>
  );
}
