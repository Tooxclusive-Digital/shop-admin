"use client";

import { AppImage } from "@/shared/ui/app-image";
import Link from "next/link";
import {
  ArrowRight,
  CalendarCheck2,
  CalendarDays,
  FileText,
  Globe,
  Instagram,
  Mail,
  MapPin,
  MessageCircle,
  Pencil,
  Phone,
  Plus,
  StickyNote,
} from "lucide-react";
import { Button } from "@/shared/ui/button";
import { Skeleton } from "@/shared/ui/skeleton";
import { cn } from "@/lib/utils";
import { useFormatMoney } from "@/shared/utils/format-money";
import { useDealActivities } from "../hooks/use-pipeline";
import { activityTone } from "../config/activity-colors";
import {
  lostLabel,
  onHoldLabel,
  SOURCE_LABELS,
} from "../config/pipeline-labels";
import type {
  Activity,
  DealSource,
  LostReason,
  OnHoldReason,
  StageTrigger,
  TimelineTab,
} from "../types/pipeline.type";
import { followUpState, formatShortDay } from "../utils/follow-up-dates";

const LOG_LABELS: Partial<Record<Activity["type"], string>> = {
  note: "Note",
  call: "Call",
  whatsapp: "WhatsApp",
  instagram: "Instagram",
  email: "Email",
  visit: "Visit",
};

const ICONS: Record<Activity["type"], React.ReactNode> = {
  created: <Plus />,
  note: <StickyNote />,
  call: <Phone />,
  whatsapp: <MessageCircle />,
  instagram: <Instagram />,
  email: <Mail />,
  visit: <MapPin />,
  stage_change: <ArrowRight />,
  field_change: <Pencil />,
  follow_up: <CalendarDays />,
};

function when(at: string) {
  return new Date(at).toLocaleString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "Africa/Lagos",
  });
}

function day(at: string) {
  return new Date(at).toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "Africa/Lagos",
  });
}

/** What an empty tab says. */
const EMPTY: Record<TimelineTab, string> = {
  timeline: "Nothing here yet.",
  notes: "No notes yet. What you write here stays with the deal.",
  activities: "No calls, WhatsApps, visits or emails logged yet.",
  follow_ups: "No follow-ups yet.",
  stages: "No moves yet.",
  files: "No files yet. Paste a screenshot or drop a file in a note.",
};

export function DealTimeline({
  dealId,
  tab = "timeline",
  hideFollowUpId,
}: {
  dealId: string;
  tab?: TimelineTab;
  /** The follow-up already shown in the block above the composer. */
  hideFollowUpId?: string | null;
}) {
  const q = useDealActivities(dealId, tab);
  // The Follow-ups tab is the full list, the one coming up included.
  const items = (q.data?.pages.flatMap((p) => p.activities) ?? []).filter(
    (a) => tab === "follow_ups" || a.id !== hideFollowUpId,
  );

  if (q.isLoading) {
    return (
      <div className="mt-6 space-y-4">
        {[0, 1, 2].map((i) => (
          <div key={i} className="flex gap-3.5">
            <Skeleton className="size-8 rounded-full" />
            <div className="flex-1 space-y-2 pt-1">
              <Skeleton className="h-3 w-48" />
              <Skeleton className="h-4 w-full max-w-md" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (!items.length) {
    return <p className="mt-6 text-sm text-muted-foreground">{EMPTY[tab]}</p>;
  }

  return (
    <>
      {tab === "files" ? (
        <Files activities={items} />
      ) : (
        <ol data-tour="deal-timeline" className="mt-6">
          {items.map((a, i) => (
            <Entry key={a.id} activity={a} last={i === items.length - 1} />
          ))}
        </ol>
      )}
      {q.hasNextPage && (
        <Button
          variant="ghost"
          className="mt-2 text-muted-foreground"
          onClick={() => q.fetchNextPage()}
          isLoading={q.isFetchingNextPage}
        >
          Show older
        </Button>
      )}
    </>
  );
}

/** Every file on the deal, newest first, with who added it and when. */
function Files({ activities }: { activities: Activity[] }) {
  const files = activities.flatMap((a) =>
    a.attachments.map((f, i) => ({ ...f, key: `${a.id}-${i}`, a })),
  );
  return (
    <ul className="mt-6 grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-3">
      {files.map((f) => (
        <li key={f.key} className="min-w-0">
          <a
            href={f.url ?? undefined}
            target="_blank"
            rel="noreferrer"
            className="block h-[104px] overflow-hidden rounded-lg border bg-muted hover:border-ring"
          >
            {f.contentType.startsWith("image/") && f.url ? (
              <AppImage
                width={200}
                height={104}
                src={f.url}
                alt={f.name}
                className="size-full object-cover"
              />
            ) : (
              <span className="flex size-full flex-col items-center justify-center gap-1.5 px-3 text-center">
                <FileText className="size-5 text-muted-foreground" />
                <span className="text-xs text-muted-foreground">
                  {(f.size / (1024 * 1024)).toFixed(1)} MB
                </span>
              </span>
            )}
          </a>
          <p className="mt-1.5 truncate text-[14px] font-medium" title={f.name}>
            {f.name}
          </p>
          <p className="truncate text-xs text-muted-foreground">
            {f.a.createdBy?.name ?? "Someone"} · {day(f.a.occurredAt)}
          </p>
        </li>
      ))}
    </ul>
  );
}

/** A message one of the store's automations sent on its own. */
function sentByItself(a: Activity) {
  return !!(a.meta as { automation?: string } | null)?.automation;
}

/** What the customer sent from the store's website, if this is that. */
function fromWebsite(a: Activity) {
  const meta = (a.meta ?? {}) as {
    source?: string;
    quoteId?: string;
    quoteNumber?: string | null;
  };
  if (meta.source !== "website") return null;
  if (a.type !== "created" && a.type !== "note") return null;
  return meta.quoteId
    ? {
        label: "Quote request",
        quote: { id: meta.quoteId, number: meta.quoteNumber ?? "The quote" },
      }
    : { label: "Website enquiry", quote: null };
}

function Entry({ activity: a, last }: { activity: Activity; last: boolean }) {
  // Things people did get a tile; things that happened to the deal
  // (moves, edits) stay a quiet line, so the conversation stands out.
  const isLog = a.type in LOG_LABELS || a.type === "created";
  const isFollowUp = a.type === "follow_up";
  const website = fromWebsite(a);
  // Each way of reaching the customer in its own colour, so a call reads
  // apart from a WhatsApp down a long timeline.
  const tone =
    isLog || isFollowUp
      ? activityTone(a.type, { done: !!a.doneAt, website: !!website })
      : null;

  return (
    <li className={cn("relative flex gap-3.5", last ? "" : "pb-[22px]")}>
      {!last && (
        <span
          aria-hidden
          className="absolute top-[34px] bottom-0 left-[15px] w-px bg-border"
        />
      )}
      <span
        className={cn(
          "inline-flex size-8 shrink-0 items-center justify-center text-muted-foreground [&_svg]:size-[15px]",
          (isLog || isFollowUp) && "rounded-full border bg-muted",
          tone && [tone.tile, tone.icon],
          a.type === "stage_change" &&
            "rounded-full bg-primary/10 text-primary",
        )}
      >
        {isFollowUp && a.doneAt ? (
          <CalendarCheck2 />
        ) : website ? (
          <Globe />
        ) : (
          ICONS[a.type]
        )}
      </span>
      <div className="min-w-0 flex-1 pt-[5px]">
        {isLog ? (
          <LogEntry activity={a} />
        ) : isFollowUp ? (
          <FollowUpEntry activity={a} />
        ) : (
          <div className="pt-px text-sm text-muted-foreground">
            <ChangeLine activity={a} /> · {day(a.occurredAt)}
          </div>
        )}
      </div>
    </li>
  );
}

function Byline({
  label,
  a,
  quote,
}: {
  label: string;
  a: Activity;
  quote?: { id: string; number: string } | null;
}) {
  return (
    <div className="text-[14px] text-muted-foreground">
      <span className="font-semibold text-foreground">{label}</span>
      {quote && (
        <>
          {" · "}
          <Link
            href={`/sales/rfqs/${quote.id}`}
            className="text-foreground hover:underline"
          >
            {quote.number}
          </Link>
        </>
      )}
      {a.createdBy
        ? ` · ${a.createdBy.name}`
        : sentByItself(a) && " · Sent by SalesCenta"}{" "}
      · {when(a.occurredAt)}
    </div>
  );
}

function LogEntry({ activity: a }: { activity: Activity }) {
  const meta = (a.meta ?? {}) as Record<string, unknown>;
  const website = fromWebsite(a);
  const label = website
    ? website.label
    : a.type === "created"
      ? "Deal opened"
      : (LOG_LABELS[a.type] ?? "Note");
  const source = meta.source as DealSource | undefined;

  return (
    <>
      <Byline label={label} a={a} quote={website?.quote} />
      {a.type === "created" && source && source !== "website" && (
        <p className="mt-1 text-sm text-muted-foreground">
          From {SOURCE_LABELS[source] ?? "elsewhere"}, into{" "}
          {String(meta.stageName ?? "the first stage")}
        </p>
      )}
      {a.body && (
        <p className="mt-1.5 text-sm leading-relaxed whitespace-pre-wrap">
          {a.body}
        </p>
      )}
      {a.attachments.length > 0 && (
        <div className="mt-2.5 flex flex-wrap gap-2">
          {a.attachments.map((f, i) =>
            f.contentType.startsWith("image/") && f.url ? (
              <a
                key={i}
                href={f.url}
                target="_blank"
                rel="noreferrer"
                className="block h-[92px] w-[132px] overflow-hidden rounded-lg border bg-muted"
              >
                <AppImage
                  width={132}
                  height={92}
                  src={f.url}
                  alt={f.name}
                  className="size-full object-cover"
                />
              </a>
            ) : f.contentType.startsWith("audio/") && f.url ? (
              <audio key={i} controls src={f.url} className="h-9" />
            ) : (
              <a
                key={i}
                href={f.url ?? undefined}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-9 items-center gap-2 rounded-lg border px-3 text-[14px] hover:bg-muted"
              >
                <FileText className="size-4 text-muted-foreground" />
                {f.name}
                <span className="text-muted-foreground">
                  {(f.size / (1024 * 1024)).toFixed(1)} MB
                </span>
              </a>
            ),
          )}
        </div>
      )}
    </>
  );
}

function FollowUpEntry({ activity: a }: { activity: Activity }) {
  const due = a.dueAt ? followUpState(a.dueAt) : null;
  return (
    <>
      <div className="text-[14px] text-muted-foreground">
        <span className="font-semibold text-foreground">
          {a.doneAt ? "Follow-up done" : "Follow-up"}
        </span>
        {a.assignedTo && ` · ${a.assignedTo.name}`} ·{" "}
        {a.doneAt
          ? when(a.doneAt)
          : due
            ? `due ${due.kind === "upcoming" ? due.label : due.label.toLowerCase()}`
            : ""}
      </div>
      <p className="mt-1 text-sm leading-relaxed">{a.body || "Follow up"}</p>
    </>
  );
}

function ChangeLine({ activity: a }: { activity: Activity }) {
  const { wholeFromMinor } = useFormatMoney();
  const meta = (a.meta ?? {}) as {
    toStageName?: string;
    fromStageName?: string;
    toStageType?: string;
    onHoldReason?: OnHoldReason;
    lostReason?: LostReason;
    field?: string;
    from?: string | number | null;
    to?: string | number | null;
    // A hand-over: the names as they were.
    fromName?: string | null;
    toName?: string | null;
    // Someone added to the deal or taken off it.
    added?: { id: string; name: string };
    removed?: { id: string; name: string };
    // A move SalesCenta made when the sale moved, and on what; or
    // because nothing had been logged for a while (Automations).
    trigger?: StageTrigger | "quiet";
    source?: {
      days?: number;
      quoteNumber?: string | null;
      invoiceNumber?: string | null;
      orderNumber?: string | null;
    };
    // A quote started from the deal, or an existing one added to it.
    quoteId?: string;
    quoteNumber?: string | null;
    attached?: boolean;
  };
  const who = a.createdBy?.name ?? "Someone";

  if (a.type === "stage_change" && meta.trigger) {
    const quote = meta.source?.quoteNumber ?? "the quote";
    const why = {
      quote_sent: `${quote} was sent`,
      quote_converted: `${quote} became an order`,
      deposit_paid: "the first payment came in",
      invoice_paid: `${meta.source?.invoiceNumber ?? "the invoice"} was paid`,
      order_fulfilled: `${meta.source?.orderNumber ?? "the order"} was fulfilled`,
      quiet: `nothing had been logged for ${
        meta.source?.days ? `${meta.source.days} days` : "a while"
      }`,
    }[meta.trigger];
    return (
      <>
        Moved to{" "}
        <span className="text-foreground">
          {meta.toStageName ?? "the next stage"}
        </span>{" "}
        when {why}
      </>
    );
  }

  if (a.type === "stage_change") {
    const to = meta.toStageName ?? "another stage";
    const reason =
      meta.toStageType === "on_hold"
        ? onHoldLabel(meta.onHoldReason)
        : meta.toStageType === "lost"
          ? lostLabel(meta.lostReason)
          : null;
    return (
      <>
        {who} moved this from {meta.fromStageName ?? "another stage"} to{" "}
        <span className="text-foreground">{to}</span>
        {reason && ` (${reason.toLowerCase()})`}
      </>
    );
  }

  const field = meta.field;
  const from = meta.from;
  const to = meta.to;
  switch (field) {
    case "valueMinor":
      return (
        <>
          {who} changed the value from{" "}
          <span className="text-foreground tabular-nums">
            {wholeFromMinor(from)}
          </span>{" "}
          to{" "}
          <span className="text-foreground tabular-nums">
            {wholeFromMinor(to)}
          </span>
        </>
      );
    case "title":
      return (
        <>
          {who} renamed it to <span className="text-foreground">{to}</span>
        </>
      );
    case "neededBy":
      return to ? (
        <>
          {who} set the needed-by date to{" "}
          <span className="text-foreground">{formatShortDay(String(to))}</span>
        </>
      ) : (
        <>{who} cleared the needed-by date</>
      );
    case "source":
      return (
        <>
          {who} set the source to{" "}
          <span className="text-foreground">
            {SOURCE_LABELS[to as DealSource] ?? to}
          </span>
        </>
      );
    case "products":
      return (
        <>
          {who} changed the products to{" "}
          <span className="text-foreground">{String(to)}</span>
        </>
      );
    case "prices":
      return (
        <>
          {who} refreshed the prices, from{" "}
          <span className="text-foreground tabular-nums">
            {wholeFromMinor(from)}
          </span>{" "}
          to{" "}
          <span className="text-foreground tabular-nums">
            {wholeFromMinor(to)}
          </span>
        </>
      );
    case "ownerUserId":
      return meta.toName ? (
        <>
          {who} handed this deal to{" "}
          <span className="text-foreground">{meta.toName}</span>
          {meta.fromName && `. ${meta.fromName} stays on it`}
        </>
      ) : (
        <>{who} handed this deal over</>
      );
    case "quote":
      return (
        <>
          {who} {meta.attached ? "added" : "started"} quote{" "}
          {meta.quoteId ? (
            <Link
              href={`/sales/rfqs/${meta.quoteId}`}
              className="text-foreground hover:underline"
            >
              {meta.quoteNumber ?? "a quote"}
            </Link>
          ) : (
            <span className="text-foreground">{meta.quoteNumber}</span>
          )}
        </>
      );
    case "collaborators": {
      const { added, removed } = meta;
      if (added) {
        return (
          <>
            {who} added <span className="text-foreground">{added.name}</span> to
            the deal
          </>
        );
      }
      if (removed && removed.id === a.createdBy?.id) {
        return <>{who} left the deal</>;
      }
      return (
        <>
          {who} took{" "}
          <span className="text-foreground">{removed?.name ?? "someone"}</span>{" "}
          off the deal
        </>
      );
    }
    case "productInterest":
      return <>{who} updated what they want</>;
    case "archivedAt":
      return (
        <>{to ? `${who} archived this deal` : `${who} restored this deal`}</>
      );
    default:
      return <>{who} updated the deal</>;
  }
}
