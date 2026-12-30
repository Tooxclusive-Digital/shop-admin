"use client";

import { useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { PaginationState } from "@tanstack/react-table";
import {
  CalendarCheck,
  CalendarClock,
  ListChecks,
  Search,
  SearchX,
  User,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { BackButton } from "@/shared/ui/back-button";
import { DataTable } from "@/shared/ui/data-table";
import { Dialog, DialogContent } from "@/shared/ui/dialog";
import { FilterChips } from "@/shared/ui/filter-chips";
import { useAuthPermissions } from "@/lib/auth/use-permissions";
import { hasPermission } from "@/lib/auth/has-permission";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { useDebounceValue } from "@/shared/hooks/use-debounce";
import {
  FOLLOW_UPS_PAGE,
  useFollowUpListActions,
  useFollowUps,
} from "../hooks/use-pipeline";
import type {
  FollowUpFilters,
  FollowUpRow,
  FollowUpTab,
} from "../types/pipeline.type";
import { formatDay, lagosToday } from "../utils/follow-up-dates";
import { useIsPhone } from "../utils/use-is-phone";
import { afterSaleDone } from "../utils/after-sale";
import { followUpColumns, makeFollowUpMobileRow } from "./follow-up-columns";
import { PickDateDialog, WhatsNext, type Ticked } from "./next-follow-up";

const TABS: FollowUpTab[] = ["due", "upcoming", "done"];

const isTab = (v: string | null): v is FollowUpTab =>
  !!v && (TABS as string[]).includes(v);

/**
 * Everything to chase in the store the switcher is on: what's due today
 * (overdue first), what's coming, and what got ticked off this week.
 * Done and Snooze work from the row, so a morning's round needs no deal
 * opened unless there's something to read.
 */
export function FollowUpsClient() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const isPhone = useIsPhone();
  const { permissions } = useAuthPermissions();
  const canAct = hasPermission(permissions, ["deals.update"]);
  const canReadAll = hasPermission(permissions, ["deals.read_all"]);
  // The store switcher decides, as on Pipeline: someone working in one
  // store sees that store's follow-ups, never the rest of the company's.
  const { activeStoreId } = useStoreScope();

  // The tab lives in the address, so a link
  // lands on Due and a refresh stays where it was.
  const tabParam = searchParams.get("tab");
  const tab: FollowUpTab = isTab(tabParam) ? tabParam : "due";

  // Everyone's first for those who see every deal; a rep only has theirs.
  const [whose, setWhose] = useState<"mine" | "everyone">("everyone");
  const [search, setSearch] = useState("");
  const q = useDebounceValue(search, 400);
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: FOLLOW_UPS_PAGE,
  });
  const firstPage = () =>
    setPagination((p) => (p.pageIndex === 0 ? p : { ...p, pageIndex: 0 }));

  const setTab = (next: FollowUpTab) => {
    firstPage();
    const params = new URLSearchParams(searchParams.toString());
    if (next === "due") params.delete("tab");
    else params.set("tab", next);
    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, {
      scroll: false,
    });
  };

  const filters = useMemo<FollowUpFilters>(
    () => ({
      tab,
      whose: canReadAll ? whose : "mine",
      storeId: activeStoreId ?? undefined,
      q: q.trim() || undefined,
    }),
    [tab, canReadAll, whose, activeStoreId, q],
  );
  const list = useFollowUps(filters, pagination);
  const { complete, snooze } = useFollowUpListActions();
  const [asking, setAsking] = useState<FollowUpRow | null>(null);
  const [picking, setPicking] = useState<FollowUpRow | null>(null);

  const rows = useMemo(() => list.data?.followUps ?? [], [list.data]);
  const counts = list.data?.counts;
  const today = list.data?.today ?? lagosToday();

  const tickOff = (row: FollowUpRow, done?: Ticked) => {
    const next = done?.next;
    return complete.mutate(
      { dealId: row.dealId, activityId: row.id, ...done },
      {
        onSuccess: () => {
          setAsking(null);
          // A won deal's follow-up is the moment to sell again.
          if (row.stageType === "won") {
            afterSaleDone(
              { id: row.customerId, name: row.customerName },
              (href) => router.push(href),
            );
            return;
          }
          toast.success(
            next
              ? `${row.customerName} done. Next follow-up ${formatDay(next.dueOn, today)}.`
              : `${row.customerName} done.`,
          );
        },
      },
    );
  };

  const putOff = (row: FollowUpRow, day: string) =>
    snooze.mutate(
      { dealId: row.dealId, activityId: row.id, dueOn: day },
      {
        onSuccess: () =>
          toast.success(
            `${row.customerName} snoozed to ${formatDay(day, today)}.`,
          ),
      },
    );

  const ctx = {
    tab,
    today,
    showWhose: filters.whose === "everyone",
    canAct,
    onDone: (row: FollowUpRow) => (row.isLast ? setAsking(row) : tickOff(row)),
    onSnooze: putOff,
    onPickDay: setPicking,
  };
  const columns = followUpColumns(ctx);
  // Rebuilt with the context, like the columns: the buttons on each card
  // need today's handlers.
  const MobileRow = makeFollowUpMobileRow(ctx);

  const searching = !!filters.q;
  const emptyState = searching
    ? {
        icon: <SearchX />,
        title: "No follow-ups match",
        description: "Try another name, or clear the search.",
      }
    : tab === "due"
      ? {
          icon: <CalendarCheck />,
          title: "Nothing due",
          description:
            filters.whose === "everyone"
              ? "Nobody has a follow-up due today. Each one shows here on the day it's due."
              : "You're up to date. Each follow-up shows here on the day it's due.",
        }
      : tab === "upcoming"
        ? {
            icon: <CalendarClock />,
            title: "Nothing coming up",
            description:
              "Follow-ups set for later days wait here until they're due.",
          }
        : {
            icon: <ListChecks />,
            title: "Nothing done this week yet",
            description: "Follow-ups ticked off since Monday show here.",
          };

  return (
    <section>
      <BackButton href="/sales/pipeline" label="Pipeline" />
      {/* As on Pipeline: the title and every control on one row. On a
          phone, the counts under the title, then the controls. */}
      <div className="mb-[22px] flex flex-wrap items-center gap-2">
        <h1 className="text-xl font-semibold tracking-tight text-foreground md:text-[1.375rem]">
          Follow-ups
        </h1>
        <span aria-hidden className="flex-1" />
        {counts && (
          <p className="order-2 -mt-1 mb-1 basis-full text-[14px] text-muted-foreground md:hidden">
            {counts.overdue > 0 && (
              <>
                <span className="font-semibold text-destructive">
                  {counts.overdue} overdue
                </span>
                {" · "}
              </>
            )}
            {counts.today} today
          </p>
        )}
        {canReadAll && (
          <FilterChips
            className="max-md:order-3"
            iconOnly
            compact
            value={whose}
            onChange={(v) => {
              firstPage();
              setWhose(v);
            }}
            chips={[
              {
                value: "everyone",
                label: "Everyone's follow-ups",
                icon: <Users />,
              },
              { value: "mine", label: "My follow-ups", icon: <User /> },
            ]}
          />
        )}
        <label className="flex h-[38px] min-w-0 flex-1 items-center gap-2 rounded-md border bg-background px-3 text-muted-foreground max-md:order-3 md:w-52 md:flex-none">
          <Search className="size-3.5" aria-hidden />
          <input
            type="search"
            aria-label="Search follow-ups"
            placeholder="Search"
            value={search}
            onChange={(e) => {
              firstPage();
              setSearch(e.target.value);
            }}
            className="min-w-0 flex-1 bg-transparent text-sm text-foreground outline-none"
          />
        </label>
      </div>

      <DataTable
        columns={columns}
        data={rows}
        // Pending, not loading: the query waits for the session, and
        // until then "Nothing due" would be a lie.
        isLoading={list.isPending}
        showSearch={false}
        getRowId={(f) => f.id}
        disableRowSelection
        serverPagination={{
          rowCount: list.data?.total ?? 0,
          pagination,
          onPaginationChange: setPagination,
        }}
        pageSizeOptions={[50, 100]}
        allowCustomPageSize={false}
        onRowClick={(f) => router.push(`/sales/pipeline/${f.dealId}`)}
        mobileRow={MobileRow}
        emptyState={emptyState}
        toolbarLeft={
          <FilterChips<FollowUpTab>
            value={tab}
            onChange={setTab}
            scrollable={isPhone}
            chips={[
              {
                value: "due",
                label: "Due",
                count: counts ? counts.overdue + counts.today : undefined,
              },
              { value: "upcoming", label: "Upcoming", count: counts?.upcoming },
              {
                value: "done",
                label: isPhone ? "Done" : "Done this week",
                count: counts?.doneThisWeek,
              },
            ]}
          />
        }
      />

      <Dialog open={!!asking} onOpenChange={(o) => !o && setAsking(null)}>
        <DialogContent className="bg-background sm:max-w-[540px]">
          {asking && (
            <WhatsNext
              isSubmitting={complete.isPending}
              onCancel={() => setAsking(null)}
              onDone={(done) => tickOff(asking, done)}
            />
          )}
        </DialogContent>
      </Dialog>

      <PickDateDialog
        open={!!picking}
        title="Snooze until"
        onCancel={() => setPicking(null)}
        onPick={(day) => {
          if (picking) putOff(picking, day);
          setPicking(null);
        }}
      />
    </section>
  );
}
