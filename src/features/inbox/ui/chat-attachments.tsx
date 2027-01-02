"use client";

import { FileText } from "lucide-react";
import { cn } from "@/lib/utils";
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

// Named even when they can be seen: a story alone looks like a photo.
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
  ours = false,
}: {
  attachments: InboxAttachment[];
  /** Sent by the shop, so it sits on the right. */
  ours?: boolean;
}) {
  return (
    <div
      className={cn(
        "flex max-w-full flex-col gap-1",
        ours ? "items-end" : "items-start",
      )}
    >
      {attachments.map((a, i) => (
        <Attachment key={i} a={a} ours={ours} />
      ))}
    </div>
  );
}

function Attachment({ a, ours }: { a: InboxAttachment; ours: boolean }) {
  const name = NAMES[a.kind] ?? NAMES.unsupported;
  if (!a.url) {
    const why = a.pending
      ? "Loading…"
      : a.kind === "unsent"
        ? null
        : "Open it in the Instagram app.";
    return (
      <p className="rounded-[18px] border border-dashed border-muted-foreground/40 px-3.5 py-2 text-[13px] text-muted-foreground">
        {name}
        {why ? `. ${why}` : ""}
      </p>
    );
  }
  return (
    <figure
      className={cn(
        "flex max-w-full flex-col gap-1",
        ours ? "items-end" : "items-start",
      )}
    >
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
      className="flex items-center gap-2 rounded-[18px] bg-foreground/[0.07] px-3.5 py-2 text-sm font-medium text-primary hover:underline"
    >
      <FileText className="size-4 shrink-0" aria-hidden />
      {type === "application/pdf" ? "PDF" : `Open ${name.toLowerCase()}`}
    </a>
  );
}
