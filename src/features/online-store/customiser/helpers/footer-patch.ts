/* eslint-disable @typescript-eslint/no-explicit-any */
import type { DraftState } from "../types/customiser.type";

const SOCIAL = [
  ["facebook", "footerFacebookHref"],
  ["instagram", "footerInstagramHref"],
  ["twitter", "footerTwitterHref"],
  ["linkedin", "footerLinkedinHref"],
  ["youtube", "footerYoutubeHref"],
] as const;

/** The whole footer as it is saved, from the draft over what is saved now. */
export function footerPatch(baseFooter: any, draft: DraftState) {
  return {
    footer: {
      ...baseFooter,
      social: SOCIAL.flatMap(([platform, field]) => {
        const href = draft[field]?.trim();
        return href ? [{ platform, href }] : [];
      }),
      newsletter: {
        ...(baseFooter?.newsletter ?? {}),
        enabled: !!draft.footerNewsletterEnabled,
      },
      whatsapp: {
        ...(baseFooter?.whatsapp ?? {}),
        enabled: !!draft.footerWhatsappEnabled,
        agents: [
          {
            ...(baseFooter?.whatsapp?.agents?.[0] ?? {}),
            // Digits with the country code, as WhatsApp takes them.
            phone: (draft.footerWhatsappPhone ?? "").replace(/\D+/g, ""),
          },
        ],
      },
      contacts: {
        ...(baseFooter?.contacts ?? {}),
        title: draft.footerContactsTitle ?? "Contact",
        lines: (draft.footerContactsLines ?? [])
          .map((l) => l.trim())
          .filter(Boolean),
      },
    },
  };
}
