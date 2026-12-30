/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import * as React from "react";
import { Panel, LabeledInput, LabeledSwitch } from "../helpers/helpers";
import { footerPatch } from "../helpers/footer-patch";
import { WhatsappField } from "./whatsapp-field";
import type { DraftState } from "../types/customiser.type";
import type { ResolvedStorefrontConfig } from "../types/storefront-config.types";
import { useAutosaveDraft } from "../context/autosave-context";
import { Button } from "@/shared/ui/button";
import {
  FaFacebookF,
  FaInstagram,
  FaTwitter,
  FaLinkedinIn,
  FaYoutube,
} from "react-icons/fa";
import { isBookingTheme } from "./theme-parts";

export function FooterEditor({
  resolved,
  draft,
  setDraft,
}: {
  resolved: ResolvedStorefrontConfig;
  draft: DraftState;
  setDraft: React.Dispatch<React.SetStateAction<DraftState>>;
}) {
  const { autosave } = useAutosaveDraft();

  const baseFooter: any = (resolved as any)?.footer ?? {};

  const baseContactsLines = Array.isArray(baseFooter?.contacts?.lines)
    ? baseFooter.contacts.lines
    : [];
  function autosaveFooter(
    overrides?: Partial<{
      footerNewsletterEnabled: boolean;
      footerWhatsappEnabled: boolean;
      footerWhatsappPhone: string;
      footerFacebookHref: string;
      footerInstagramHref: string;
      footerTwitterHref: string;
      footerLinkedinHref: string;
      footerYoutubeHref: string;
      footerContactsLines: string[];
    }>,
    opts?: { debounceMs?: number },
  ) {
    autosave(footerPatch(baseFooter, { ...draft, ...overrides }), {
      debounceMs: opts?.debounceMs ?? 800,
    });
  }

  return (
    <div className="space-y-8">
      <Panel>
        <LabeledSwitch
          label="WhatsApp button"
          description="Shoppers tap it to chat with you."
          checked={!!draft.footerWhatsappEnabled}
          onCheckedChange={(v) => {
            setDraft((d) => ({ ...d, footerWhatsappEnabled: v }));
            autosaveFooter({ footerWhatsappEnabled: v }, { debounceMs: 0 });
          }}
        />
        <WhatsappField
          value={draft.footerWhatsappPhone || ""}
          onChange={(v) => {
            setDraft((d) => ({ ...d, footerWhatsappPhone: v }));
            autosaveFooter({ footerWhatsappPhone: v });
          }}
        />
      </Panel>

      <div className="space-y-3">
        <div className="text-sm font-semibold">Your social pages</div>

        <div className="grid grid-cols-1 gap-3">
          <SocialRow
            icon={<FaFacebookF className="h-4 w-4" />}
            label="Facebook"
            value={draft.footerFacebookHref || ""}
            placeholder="https://facebook.com/yourpage"
            onChange={(v) => {
              setDraft((d) => ({ ...d, footerFacebookHref: v }));
              autosaveFooter({ footerFacebookHref: v });
            }}
          />

          <SocialRow
            icon={<FaInstagram className="h-4 w-4" />}
            label="Instagram"
            value={draft.footerInstagramHref || ""}
            placeholder="https://instagram.com/yourhandle"
            onChange={(v) => {
              setDraft((d) => ({ ...d, footerInstagramHref: v }));
              autosaveFooter({ footerInstagramHref: v });
            }}
          />

          <SocialRow
            icon={<FaTwitter className="h-4 w-4" />}
            label="Twitter / X"
            value={draft.footerTwitterHref || ""}
            placeholder="https://x.com/yourhandle"
            onChange={(v) => {
              setDraft((d) => ({ ...d, footerTwitterHref: v }));
              autosaveFooter({ footerTwitterHref: v });
            }}
          />

          <SocialRow
            icon={<FaLinkedinIn className="h-4 w-4" />}
            label="LinkedIn"
            value={draft.footerLinkedinHref || ""}
            placeholder="https://linkedin.com/company/yourcompany"
            onChange={(v) => {
              setDraft((d) => ({ ...d, footerLinkedinHref: v }));
              autosaveFooter({ footerLinkedinHref: v });
            }}
          />

          <SocialRow
            icon={<FaYoutube className="h-4 w-4" />}
            label="YouTube"
            value={draft.footerYoutubeHref || ""}
            placeholder="https://youtube.com/@yourchannel"
            onChange={(v) => {
              setDraft((d) => ({ ...d, footerYoutubeHref: v }));
              autosaveFooter({ footerYoutubeHref: v });
            }}
          />
        </div>
      </div>

      <div className="space-y-3">
        <div>
          <div className="text-sm font-semibold">How to reach you</div>
          <div className="mt-1 text-xs text-muted-foreground">
            Your email, phone or address, one on each line.
          </div>
        </div>

        <div className="space-y-2">
          {(draft.footerContactsLines ?? baseContactsLines).map(
            (line: any, idx: number) => (
              <div key={idx} className="flex gap-2">
                <input
                  className="flex-1 rounded-md border px-3 py-2 text-sm"
                  value={line}
                  placeholder="e.g. info@example.com"
                  onChange={(e) => {
                    const lines = [
                      ...(draft.footerContactsLines ?? baseContactsLines),
                    ];
                    lines[idx] = e.target.value;
                    setDraft((d) => ({ ...d, footerContactsLines: lines }));
                    autosaveFooter({ footerContactsLines: lines });
                  }}
                />

                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    const lines = (
                      draft.footerContactsLines ?? baseContactsLines
                    ).filter((_: any, i: any) => i !== idx);
                    setDraft((d) => ({ ...d, footerContactsLines: lines }));
                    autosaveFooter(
                      { footerContactsLines: lines },
                      { debounceMs: 0 },
                    );
                  }}
                >
                  Remove
                </Button>
              </div>
            ),
          )}
        </div>

        <Button
          type="button"
          size="sm"
          variant="secondary"
          onClick={() =>
            setDraft((d) => ({
              ...d,
              footerContactsLines: [
                ...(d.footerContactsLines ?? baseContactsLines),
                "",
              ],
            }))
          }
        >
          Add line
        </Button>
      </div>

      {isBookingTheme(resolved.meta?.themeKey) ? null : (
        <LabeledSwitch
          label="Email sign-up box"
          description="Collects emails you can send news to."
          checked={!!draft.footerNewsletterEnabled}
          onCheckedChange={(v) => {
            setDraft((d) => ({ ...d, footerNewsletterEnabled: v }));
            autosaveFooter({ footerNewsletterEnabled: v }, { debounceMs: 0 });
          }}
        />
      )}
    </div>
  );
}

function SocialRow(props: {
  icon: React.ReactNode;
  label: string;
  value: string;
  placeholder?: string;
  onChange: (v: string) => void;
}) {
  const { icon, label, value, placeholder, onChange } = props;

  return (
    <div className="flex items-center gap-3 mt-4">
      <div className="h-9 w-9 rounded-lg border bg-muted/30 flex items-center justify-center text-muted-foreground">
        {icon}
      </div>

      <div className="flex-1">
        <LabeledInput
          label={label}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
        />
      </div>

      {value?.trim() ? (
        <Button
          type="button"
          size={"sm"}
          variant="clean"
          onClick={() =>
            window.open(value.trim(), "_blank", "noopener,noreferrer")
          }
        >
          Test
        </Button>
      ) : (
        <Button type="button" size={"sm"} variant="clean" disabled>
          Test
        </Button>
      )}
    </div>
  );
}
