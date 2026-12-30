"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Activity as ActivityIcon,
  CalendarCheck2,
  CalendarDays,
  Instagram,
  ListFilter,
  Mail,
  MapPin,
  MessageCircle,
  Paperclip,
  Phone,
  StickyNote,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import { EmptyState } from "@/shared/ui/empty-state";
import Loading from "@/shared/ui/loading";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/shared/ui/sheet";
import { useAssignableUsers, useTeamActivity } from "../hooks/use-pipeline";
import type { TeamActivity, TeamActivityFilters } from "../api/pipeline.api";
import { activityTone } from "../config/activity-colors";
import { formatDay, lagosDayOf, lagosToday } from "../utils/follow-up-dates";

type Kind = TeamActivity["type"];
type Period = NonNullable<TeamActivityFilters["period"]>;

const ALL = "all";
const EVERYONE = "everyone";

const KINDS: { value: Kind | typeof ALL; label: string }[] = [
  { value: ALL, label: "Everything" },
  { value: "follow_up", label: "Follow-ups" },
  { value: "call", label: "Calls" },
  { value: "whatsapp", label: "WhatsApp" },
  { value: "visit", label: "Visits" },
  { value: "email", label: "Emails" },
  { value: "instagram", label: "Instagram" },
  { value: "note", label: "Notes" },
];

const PERIODS: { value: Period | typeof ALL; label: string }[] = [
  { value: ALL, label: "Any time" },
  { value: "today", label: "Today" },
  { value: "this_week", label: "This week" },
  { value: "last_week", label: "Last week" },
  { value: "this_month", label: "This month" },
];

const ICONS: Record<Kind, React.ReactNode> = {
  note: <StickyNote />,
  call: <Phone />,
  whatsapp: <MessageCircle />,
  instagram: <Instagram />,
  email: <Mail />,
  visit: <MapPin />,
  follow_up: <CalendarDays />,
};

/** "logged a call", after the person's name. */
const VERBS: Record<Exclude<Kind, "follow_up">, string> = {
  note: "added a note",
  call: "logged a call",
  whatsapp: "logged a WhatsApp",
  instagram: "logged an Instagram chat",
  email: "logged an email",
  visit: "logged a visit",
};

/** "set a follow-up for Thu 23 Oct", "ticked off a follow-up". */
function verb(a: TeamActivity) {
  if (a.type !== "follow_up") return VERBS[a.type];
  if (a.event === "done") return "ticked off a follow-up";
  return a.dueAt
    ? `set a follow-up for ${formatDay(lagosDayOf(a.dueAt))}`
    : "set a follow-up";
}

/** "Today, 14:05" or "Thu 15 Oct, 18:00", in Lagos. */
function when(at: string) {
  const d = new Date(at);
  const time = d.toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Africa/Lagos",
  });
  const day = d.toLocaleDateString("en-CA", { timeZone: "Africa/Lagos" });
  if (day === lagosToday()) return `Today, ${time}`;
  const date = d.toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "Africa/Lagos",
  });
  return `${date}, ${time}`;
}

/**
 * What the team did across the store's deals, newest first, in a panel
 * over the board: follow-ups set and ticked off, and calls, WhatsApps,
 * visits, emails and notes logged, by who did them. For owners and
 * managers, to see the work being done without opening each deal.
 */
export function ActivityPanel({
  open,
  onOpenChange,
  storeId,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  storeId: string;
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        aria-describedby={undefined}
        className="w-full gap-0 bg-background p-0 sm:max-w-[400px]"
      >
        <SheetHeader className="shrink-0 px-4 pt-3.5 pb-2.5">
          <SheetTitle>Activity</SheetTitle>
        </SheetHeader>
        {/* Mounted only while open, so the board never fetches it. */}
        <Feed storeId={storeId} />
      </SheetContent>
    </Sheet>
  );
}

function Feed({ storeId }: { storeId: string }) {
  const people = useAssignableUsers(storeId);

  const [kind, setKind] = useState<Kind | typeof ALL>(ALL);
  const [person, setPerson] = useState<string>(EVERYONE);
  const [period, setPeriod] = useState<Period | typeof ALL>(ALL);

  const filters = useMemo<TeamActivityFilters>(
    () => ({
      storeId,
      ...(kind !== ALL ? { type: kind } : {}),
      ...(person !== EVERYONE ? { personId: person } : {}),
      ...(period !== ALL ? { period } : {}),
    }),
    [storeId, kind, person, period],
  );
  const feed = useTeamActivity(filters);
  const rows = useMemo(
    () => feed.data?.pages.flatMap((p) => p.activities) ?? [],
    [feed.data],
  );

  const narrowed = (kind !== ALL ? 1 : 0) + (period !== ALL ? 1 : 0);
  const filtered = narrowed > 0 || person !== EVERYONE;
  // Picking the kind shouldn't close the menu on the period.
  const keepOpen = (e: Event) => e.preventDefault();

  return (
    <>
      <div className="flex shrink-0 items-center gap-2 border-b px-4 pb-3">
        <Select value={person} onValueChange={setPerson}>
          <SelectTrigger aria-label="Whose activity" className="px-3">
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="max-h-80">
            <SelectItem value={EVERYONE}>Everyone</SelectItem>
            {(people.data ?? []).map((p) => (
              <SelectItem key={p.id} value={p.id}>
                {p.isYou ? `${p.name} (you)` : p.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="outline"
              className="px-2.5"
              aria-label={
                narrowed
                  ? `Filter by kind and time, ${narrowed} on`
                  : "Filter by kind and time"
              }
            >
              <ListFilter />
              {narrowed > 0 && <Badge variant="count">{narrowed}</Badge>}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="end"
            className="max-h-[70dvh] w-48 overflow-y-auto"
          >
            <DropdownMenuLabel className="text-xs text-muted-foreground">
              When
            </DropdownMenuLabel>
            <DropdownMenuRadioGroup
              value={period}
              onValueChange={(v) => setPeriod(v as Period | typeof ALL)}
            >
              {PERIODS.map((p) => (
                <DropdownMenuRadioItem
                  key={p.value}
                  value={p.value}
                  onSelect={keepOpen}
                >
                  {p.label}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
            <DropdownMenuSeparator />
            <DropdownMenuLabel className="text-xs text-muted-foreground">
              Kind
            </DropdownMenuLabel>
            <DropdownMenuRadioGroup
              value={kind}
              onValueChange={(v) => setKind(v as Kind | typeof ALL)}
            >
              {KINDS.map((k) => (
                <DropdownMenuRadioItem
                  key={k.value}
                  value={k.value}
                  onSelect={keepOpen}
                >
                  {k.label}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto">
        {feed.isPending ? (
          <Loading />
        ) : rows.length === 0 ? (
          <div className="p-4">
            <EmptyState
              icon={<ActivityIcon />}
              title={filtered ? "Nothing matches" : "Nothing logged yet"}
              description={
                filtered
                  ? "Try someone else, another kind, or a longer period."
                  : "The calls, WhatsApps, visits, notes and follow-ups your team logs on deals show here, newest first."
              }
            />
          </div>
        ) : (
          <>
            <ul className="divide-y">
              {rows.map((a) => (
                <Row key={a.id} activity={a} />
              ))}
            </ul>
            {feed.hasNextPage && (
              <div className="flex justify-center border-t p-4">
                <Button
                  variant="outline"
                  onClick={() => feed.fetchNextPage()}
                  isLoading={feed.isFetchingNextPage}
                >
                  Show older
                </Button>
              </div>
            )}
          </>
        )}
      </div>
    </>
  );
}

function Row({ activity: a }: { activity: TeamActivity }) {
  const done = a.event === "done";
  const tone = activityTone(a.type, { done });
  const body = a.body?.trim();
  return (
    <li className="flex gap-3.5 px-4 py-3.5">
      <span
        aria-hidden
        className={cn(
          "inline-flex size-8 shrink-0 items-center justify-center rounded-full border [&_svg]:size-[15px]",
          tone?.tile,
          tone?.icon,
        )}
      >
        {done ? <CalendarCheck2 /> : ICONS[a.type]}
      </span>
      <div className="min-w-0 flex-1">
        <div className="text-[14px] text-muted-foreground">
          <span className="font-semibold text-foreground">
            {a.person.isYou ? "You" : a.person.name}
          </span>{" "}
          {verb(a)} · {when(a.occurredAt)}
          {a.cancelled && " · closed when the deal moved on"}
        </div>
        <Link
          href={`/sales/pipeline/${a.deal.id}`}
          className="mt-0.5 block truncate text-sm hover:underline"
        >
          <span className="font-semibold text-foreground">
            {a.customerName}
          </span>
          <span className="text-muted-foreground">
            {" "}
            · {a.deal.title} · {a.deal.stageName}
          </span>
        </Link>
        {body && (
          <p className="mt-1.5 line-clamp-3 text-[14.5px] leading-relaxed whitespace-pre-wrap">
            {body}
          </p>
        )}
        {a.attachments > 0 && (
          <p className="mt-1 inline-flex items-center gap-1 text-[13.5px] text-muted-foreground">
            <Paperclip className="size-3.5" aria-hidden />
            {a.attachments} {a.attachments === 1 ? "file" : "files"}
          </p>
        )}
      </div>
    </li>
  );
}
