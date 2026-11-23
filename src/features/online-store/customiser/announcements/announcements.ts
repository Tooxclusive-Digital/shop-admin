/**
 * Storefront announcements (workspace/docs/storefront-announcements/plan.md):
 * offer popups, email sign-up popups and top bar messages, with dates. Saved
 * in the store's override as `ui.announcements` (the backend's
 * announcements.schema.ts), and drafted and published like the rest of the
 * storefront.
 */
export type AnnouncementKind = "offer" | "emails" | "bar";
export type AnnouncementPages = "all" | "home" | "collections";

export type Announcement = {
  id: string;
  kind: AnnouncementKind;
  enabled: boolean;
  title?: string;
  /** The popup's text, or the bar's line. */
  message?: string;
  image?: { src: string; alt?: string };
  /** The popup's button, or the bar's link. */
  button?: { label: string; href: string };
  discountCode?: { id: string; code: string };
  startsAt?: string | null;
  endsAt?: string | null;
  pages?: AnnouncementPages;
  /** Collection slugs, when `pages` is "collections". */
  collections?: string[];
  createdAt: string;
};

export type AnnouncementResult = {
  id: string;
  views: number;
  clicks: number;
  copies: number;
  codeUses: number | null;
};

export type AnnouncementStatus = "live" | "scheduled" | "ended" | "off";

export const KIND_LABEL: Record<AnnouncementKind, string> = {
  offer: "Offer popup",
  emails: "Collect emails",
  bar: "Top bar message",
};

export const KIND_HINT: Record<AnnouncementKind, string> = {
  offer: "A sale or offer, with a button and a code to copy",
  emails: "Ask shoppers to join your email list",
  bar: "A line across the top of every page",
};

export const STATUS_LABEL: Record<AnnouncementStatus, string> = {
  live: "Live",
  scheduled: "Scheduled",
  ended: "Ended",
  off: "Off",
};

export function newAnnouncement(kind: AnnouncementKind): Announcement {
  return {
    id: crypto.randomUUID(),
    kind,
    enabled: true,
    ...(kind === "emails"
      ? {
          title: "Join our list",
          message: "New arrivals and offers, straight to your inbox.",
          button: { label: "Subscribe", href: "" },
        }
      : {}),
    ...(kind !== "bar" ? { pages: "all" as const } : {}),
    createdAt: new Date().toISOString(),
  };
}

export function statusOf(a: Announcement, now = new Date()): AnnouncementStatus {
  if (!a.enabled) return "off";
  if (a.endsAt && new Date(a.endsAt) < now) return "ended";
  if (a.startsAt && new Date(a.startsAt) > now) return "scheduled";
  return "live";
}

/** The name the list shows: its title, or a bar's line. */
export function nameOf(a: Announcement): string {
  const text = (a.kind === "bar" ? a.message : a.title)?.trim();
  return text || `Untitled ${KIND_LABEL[a.kind].toLowerCase()}`;
}

/**
 * What stops it showing on the store. The customiser saves as you type,
 * so an announcement can be saved without these; the storefront skips it.
 */
export function problemsOf(a: Announcement): string[] {
  const problems: string[] = [];
  if (a.kind === "bar" && !a.message?.trim())
    problems.push("Add a message: the bar won’t show without one.");
  if (a.kind !== "bar" && !a.title?.trim())
    problems.push("Add a title: the popup won’t show without one.");
  if (a.button?.label?.trim() && a.kind !== "emails" && !a.button.href.trim())
    problems.push("Add a link for the button, or clear its label.");
  if (a.startsAt && a.endsAt && new Date(a.endsAt) < new Date(a.startsAt))
    problems.push("It ends before it starts.");
  if (a.pages === "collections" && !a.collections?.length)
    problems.push("Choose at least one collection.");
  return problems;
}

/* ---------- Dates: whole days in the merchant's own time ---------- */

/** "2026-11-28" from a saved start or end. */
export function toDateInput(iso?: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** The start of that day, here. */
export function startOfDayIso(date: string): string | null {
  if (!date) return null;
  const [y, m, d] = date.split("-").map(Number);
  return new Date(y, m - 1, d, 0, 0, 0, 0).toISOString();
}

/** The last moment of that day, here. */
export function endOfDayIso(date: string): string | null {
  if (!date) return null;
  const [y, m, d] = date.split("-").map(Number);
  return new Date(y, m - 1, d, 23, 59, 59, 999).toISOString();
}

const dayFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
});

export function datesLabel(a: Announcement): string {
  const from = a.startsAt ? dayFormat.format(new Date(a.startsAt)) : null;
  const to = a.endsAt ? dayFormat.format(new Date(a.endsAt)) : null;
  if (from && to) return `${from} – ${to}`;
  if (from) return `From ${from}`;
  if (to) return `Until ${to}`;
  return "No end date";
}

export function resultsLabel(
  a: Announcement,
  r: AnnouncementResult | undefined,
): string | null {
  if (!r) return null;
  const parts = [
    `${r.views.toLocaleString()} ${r.views === 1 ? "view" : "views"}`,
  ];
  if (a.kind !== "emails" && (a.button?.label || r.clicks))
    parts.push(`${r.clicks.toLocaleString()} ${r.clicks === 1 ? "click" : "clicks"}`);
  if (a.discountCode && r.codeUses != null)
    parts.push(`${r.codeUses.toLocaleString()} used the code`);
  return parts.join(" · ");
}
