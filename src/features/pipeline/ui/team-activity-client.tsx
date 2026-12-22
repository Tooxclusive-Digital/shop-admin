"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Activity as ActivityIcon,
  CalendarCheck2,
  CalendarDays,
  ChevronDown,
  Instagram,
  Mail,
  MapPin,
  MessageCircle,
  Paperclip,
  Phone,
  StickyNote,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/shared/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import { EmptyState } from "@/shared/ui/empty-state";
import { FilterChips } from "@/shared/ui/filter-chips";
import Loading from "@/shared/ui/loading";
import { useAuthPermissions } from "@/lib/auth/use-permissions";
import { hasPermission } from "@/lib/auth/has-permission";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { useAssignableUsers, useTeamActivity } from "../hooks/use-pipeline";
import type { TeamActivity, TeamActivityFilters } from "../api/pipeline.api";
import { activityTone } from "../config/activity-colors";
import { formatDay, lagosDayOf, lagosToday } from "../utils/follow-up-dates";

type Kind = TeamActivity["type"];
type Period = NonNullable<TeamActivityFilters["period"]>;

const ALL = "all";
const EVERYONE = "everyone";

const KINDS: { value: Kind | typeof ALL; label: string }[] = [
  { value: ALL, label: "All" },
  { value: "follow_up", label: "Follow-ups" },
  { value: "call", label: "Calls" },
  { value: "whatsapp", label: "WhatsApp" },
  { value: "visit", label: "Visits" },
  { value: "email", label: "Emails" },
  { value: "instagram", label: "Instagram" },
  { value: "note", label: "Notes" },
];

const PERIODS: { value: Period | typeof ALL; label: string }[] = [
  { value: ALL, label: "All time" },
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
 * What the team did across the store's deals, newest first: follow-ups
 * set and ticked off, and calls, WhatsApps, visits, emails and notes
 * logged, by who did them. For owners and managers, to see the work
 * being done without opening each deal. The store is the one picked at
 * the top, as on the board.
 */
export function TeamActivityClient() {
  const { activeStoreId } = useStoreScope();
  const { permissions } = useAuthPermissions();
  const canSee = hasPermission(permissions, ["deals.read_all"]);
  const people = useAssignableUsers(canSee ? activeStoreId : null);

  const [kind, setKind] = useState<Kind | typeof ALL>(ALL);
  const [person, setPerson] = useState<string>(EVERYONE);
  const [period, setPeriod] = useState<Period | typeof ALL>(ALL);

  const filters = useMemo<TeamActivityFilters | null>(
    () =>
      canSee && activeStoreId
        ? {
            storeId: activeStoreId,
            ...(kind !== ALL ? { type: kind } : {}),
            ...(person !== EVERYONE ? { personId: person } : {}),
            ...(period !== ALL ? { period } : {}),
          }
        : null,
    [canSee, activeStoreId, kind, person, period],
  );
  const feed = useTeamActivity(filters);
  const rows = useMemo(
    () => feed.data?.pages.flatMap((p) => p.activities) ?? [],
    [feed.data],
  );

  if (!activeStoreId) return <Loading />;
  if (!canSee) {
    return (
      <EmptyState
        icon={<ActivityIcon />}
        title="Only owners and managers see the team's activity"
        description="Your own work is on each deal and in Follow-ups."
      />
    );
  }

  const personName =
    person === EVERYONE
      ? "Everyone"
      : (people.data?.find((p) => p.id === person)?.name ?? "Someone");
  const periodName = PERIODS.find((p) => p.value === period)?.label;
  const filtered = kind !== ALL || person !== EVERYONE || period !== ALL;

  return (
    <section>
      {/* As on Follow-ups: the title and the controls on one row. */}
      <div className="mb-[22px] flex flex-wrap items-center gap-2">
        <h1 className="text-xl font-semibold tracking-tight text-foreground md:text-[1.375rem]">
          Activities
        </h1>
        <span aria-hidden className="flex-1" />
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" className="max-w-[220px]">
              <span className="truncate">{personName}</span>
              <ChevronDown className="text-muted-foreground" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="end"
            className="max-h-80 w-56 overflow-y-auto"
          >
            <DropdownMenuRadioGroup value={person} onValueChange={setPerson}>
              <DropdownMenuRadioItem value={EVERYONE}>
                Everyone
              </DropdownMenuRadioItem>
              <DropdownMenuSeparator />
              {(people.data ?? []).map((p) => (
                <DropdownMenuRadioItem key={p.id} value={p.id}>
                  {p.isYou ? `${p.name} (you)` : p.name}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </DropdownMenuContent>
        </DropdownMenu>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline">
              {periodName}
              <ChevronDown className="text-muted-foreground" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-44">
            <DropdownMenuRadioGroup
              value={period}
              onValueChange={(v) => setPeriod(v as Period | typeof ALL)}
            >
              {PERIODS.map((p) => (
                <DropdownMenuRadioItem key={p.value} value={p.value}>
                  {p.label}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <FilterChips
        className="mb-4"
        value={kind}
        onChange={(v) => setKind(v as Kind | typeof ALL)}
        chips={KINDS}
      />

      {feed.isPending ? (
        <Loading />
      ) : rows.length === 0 ? (
        <EmptyState
          icon={<ActivityIcon />}
          title={filtered ? "Nothing matches" : "Nothing logged yet"}
          description={
            filtered
              ? "Try someone else, another kind, or a longer period."
              : "Follow-ups your team sets and ticks off, and the calls, WhatsApps, visits and notes they log on deals, show here, newest first."
          }
        />
      ) : (
        <>
          <ul className="divide-y rounded-[10px] border">
            {rows.map((a) => (
              <Row key={a.id} activity={a} />
            ))}
          </ul>
          {feed.hasNextPage && (
            <div className="mt-4 flex justify-center">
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
    </section>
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
