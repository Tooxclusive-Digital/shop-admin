"use client";

import { FileText } from "lucide-react";
import { AppImage } from "@/shared/ui/app-image";
import type { InboxAttachment } from "../types/inbox";

const NAMES: Record<InboxAttachment["kind"], string> = {
  image: "Photo",
  video: "Video",
  audio: "Voice note",
  file: "File",
  share: "Shared post",
  story_reply: "Replied to your story",
  story_mention: "Mentioned you in their story",
  view_once: "View-once photo",
  unsupported: "A message Instagram doesn't pass on",
  unsent: "Message unsent",
};

// What to do about the ones that never arrive here.
const ONLY_THERE = "Open it in the Instagram app.";

/** Who sent what: a story is named even when it can be seen. */
const NAMED = new Set<InboxAttachment["kind"]>([
  "share",
  "story_reply",
  "story_mention",
]);

/**
 * What came with an Instagram message: photos, videos and voice notes to
 * see and play here, or what it was when there's nothing to show.
 */
export function ChatAttachments({
  attachments,
}: {
  attachments: InboxAttachment[];
}) {
  return (
    <div className="flex max-w-full flex-col items-end gap-1.5">
      {attachments.map((a, i) => (
        <Attachment key={i} a={a} />
      ))}
    </div>
  );
}

function Attachment({ a }: { a: InboxAttachment }) {
  const name = NAMES[a.kind] ?? NAMES.unsupported;
  if (!a.url) {
    const why = a.pending
      ? "Loading…"
      : a.kind === "unsent"
        ? null
        : a.kind === "view_once" || a.kind === "unsupported"
          ? ONLY_THERE
          : "No longer on Instagram.";
    return (
      <p className="rounded-2xl rounded-br-md border border-dashed border-border px-3.5 py-2 text-[13px] text-muted-foreground">
        {name}
        {why ? `. ${why}` : ""}
      </p>
    );
  }
  return (
    <figure className="flex max-w-full flex-col items-end gap-1">
      {NAMED.has(a.kind) && (
        <figcaption className="text-xs text-muted-foreground">
          {name}
        </figcaption>
      )}
      <Media url={a.url} type={a.contentType} name={name} />
    </figure>
  );
}

function Media({
  url,
  type,
  name,
}: {
  url: string;
  type: string | null;
  name: string;
}) {
  if (type?.startsWith("image/")) {
    return (
      <a
        href={url}
        target="_blank"
        rel="noreferrer"
        aria-label={`Open ${name.toLowerCase()} in a new tab`}
      >
        <AppImage
          src={url}
          alt={name}
          width={480}
          height={480}
          sizes="240px"
          className="h-auto max-h-72 w-auto max-w-60 rounded-xl border border-border object-contain"
        />
      </a>
    );
  }
  if (type?.startsWith("video/")) {
    return (
      <video
        src={url}
        controls
        preload="metadata"
        aria-label={name}
        className="max-h-72 max-w-60 rounded-xl border border-border"
      />
    );
  }
  if (type?.startsWith("audio/")) {
    return (
      <audio
        src={url}
        controls
        preload="metadata"
        aria-label={name}
        className="h-10 w-64 max-w-full"
      />
    );
  }
  return (
    <a
      href={url}
      target="_blank"
      rel="noreferrer"
      className="flex items-center gap-2 rounded-2xl rounded-br-md bg-muted px-3.5 py-2 text-sm font-medium text-primary hover:underline"
    >
      <FileText className="size-4 shrink-0" aria-hidden />
      {type === "application/pdf" ? "PDF" : `Open ${name.toLowerCase()}`}
    </a>
  );
}
