"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { useQueryClient } from "@tanstack/react-query";
import { Plus, Search, SlidersHorizontal } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/shared/ui/button";
import Loading from "@/shared/ui/loading";
import PageHeader from "@/shared/ui/page-header";
import { FilterChips } from "@/shared/ui/filter-chips";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { useAuthPermissions } from "@/lib/auth/use-permissions";
import { hasPermission } from "@/lib/auth/has-permission";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { useAccessibleStores } from "@/features/settings/stores/core/hooks/use-accessible-stores";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useDebounceValue } from "@/shared/hooks/use-debounce";
import { useFormatMoney } from "@/shared/utils/format-money";
import { fetchColumnPage } from "../api/pipeline.api";
import {
  apiMessage,
  useBoard,
  usePipeline,
  useSetupPipeline,
} from "../hooks/use-pipeline";
import { SOURCE_LABELS } from "../config/pipeline-labels";
import type {
  Board,
  BoardFilters,
  BoardSort,
  DealSource,
  FollowUpFilter,
} from "../types/pipeline.type";
import { lagosToday } from "../utils/follow-up-dates";
import { PipelineBoard } from "./pipeline-board";
import { QuickAddDialog } from "./quick-add-dialog";
import { TemplatePicker } from "./template-picker";

const ALL = "all";

const SORT_LABELS: Record<BoardSort, string> = {
  next_follow_up: "Next follow-up",
  value: "Value",
  newest: "Newest",
  needed_by: "Needed by",
};

const FOLLOW_UP_LABELS: Record<FollowUpFilter, string> = {
  overdue: "Overdue",
  today: "Due today",
  upcoming: "Upcoming",
};

export function PipelineClient() {
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const qc = useQueryClient();
  const { permissions } = useAuthPermissions();
  const canCreate = hasPermission(permissions, ["deals.create"]);
  const canMove = hasPermission(permissions, ["deals.update"]);
  const canSettings = hasPermission(permissions, ["deals.settings"]);
  const canReadAll = hasPermission(permissions, ["deals.read_all"]);

  const { activeStoreId } = useStoreScope();
  const { data: stores = [] } = useAccessibleStores();
  const storeName =
    stores.find((s: { id: string }) => s.id === activeStoreId)?.name ??
    "this store";

  const pipeline = usePipeline(activeStoreId);
  const setup = useSetupPipeline(activeStoreId);

  // Null until someone picks: permissions arrive after the first render,
  // so a default fixed then would open a manager's board on "Mine".
  const [whoseChoice, setWhose] = useState<"mine" | "everyone" | null>(null);
  const whose = whoseChoice ?? (canReadAll ? "everyone" : "mine");
  const [source, setSource] = useState<DealSource | typeof ALL>(ALL);
  const [followUp, setFollowUp] = useState<FollowUpFilter | typeof ALL>(ALL);
  const [sort, setSort] = useState<BoardSort>("next_follow_up");
  const [search, setSearch] = useState("");
  const q = useDebounceValue(search.trim(), 250);

  const filters: BoardFilters | null = useMemo(
    () =>
      activeStoreId && pipeline.data?.isSetUp
        ? {
            storeId: activeStoreId,
            whose: canReadAll ? whose : "mine",
            ...(source !== ALL ? { source } : {}),
            ...(followUp !== ALL ? { followUp } : {}),
            ...(q ? { q } : {}),
            sort,
          }
        : null,
    [
      activeStoreId,
      pipeline.data?.isSetUp,
      canReadAll,
      whose,
      source,
      followUp,
      q,
      sort,
    ],
  );
  const board = useBoard(filters);

  const [quickAdd, setQuickAdd] = useState<{ stageId: string | null } | null>(
    null,
  );
  const [loadingMore, setLoadingMore] = useState<string | null>(null);

  // N opens the quick-add from anywhere on the board, unless someone is
  // typing or a dialog is already up.
  useEffect(() => {
    if (!canCreate || !pipeline.data?.isSetUp) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "n" && e.key !== "N") return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const el = e.target as HTMLElement | null;
      if (
        el?.closest("input, textarea, select, [contenteditable=true]") ||
        document.querySelector("[role=dialog]")
      ) {
        return;
      }
      e.preventDefault();
      setQuickAdd({ stageId: null });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [canCreate, pipeline.data?.isSetUp]);

  const loadMore = async (stageId: string) => {
    if (!filters) return;
    const key = ["pipeline", "board", filters];
    const current = qc.getQueryData<Board>(key);
    if (!current?.isSetUp) return;
    const col = current.stages.find((s) => s.id === stageId);
    if (!col) return;
    setLoadingMore(stageId);
    try {
      const page = await fetchColumnPage(axios, {
        ...filters,
        stageId,
        offset: col.deals.length,
        limit: 25,
      });
      qc.setQueryData<Board>(key, (prev) =>
        prev?.isSetUp
          ? {
              ...prev,
              stages: prev.stages.map((s) =>
                s.id === stageId
                  ? {
                      ...s,
                      deals: [
                        ...s.deals,
                        ...page.deals.filter(
                          (d) => !s.deals.some((x) => x.id === d.id),
                        ),
                      ],
                      hasMore: page.hasMore,
                    }
                  : s,
              ),
            }
          : prev,
      );
    } catch (err) {
      toast.error(apiMessage(err, "Couldn't load more deals"));
    } finally {
      setLoadingMore(null);
    }
  };

  if (!activeStoreId || pipeline.isLoading) return <Loading />;
  if (pipeline.isError || !pipeline.data) {
    return (
      <>
        <PageHeader title="Pipeline" />
        <p className="text-sm text-muted-foreground">
          {apiMessage(
            pipeline.error,
            "The pipeline didn't load. Refresh to try again.",
          )}
        </p>
      </>
    );
  }

  if (!pipeline.data.isSetUp) {
    return (
      <TemplatePicker
        storeName={storeName}
        templates={pipeline.data.templates}
        suggestedKey={pipeline.data.suggestedTemplateKey}
        canSetUp={canSettings}
        isSubmitting={setup.isPending}
        onSetUp={(key) => setup.mutate(key)}
      />
    );
  }

  const data = board.data?.isSetUp ? board.data : null;

  return (
    <>
      <PageHeader title="Pipeline">
        {canSettings && (
          <Button variant="outline" size="icon" asChild>
            <Link
              href="/sales/pipeline/settings"
              aria-label="Pipeline settings"
            >
              <SlidersHorizontal />
            </Link>
          </Button>
        )}
        {canCreate && (
          <Button onClick={() => setQuickAdd({ stageId: null })}>
            <Plus />
            Add deal
            <kbd className="rounded bg-white/20 px-1.5 font-sans text-[11px] font-semibold">
              N
            </kbd>
          </Button>
        )}
      </PageHeader>

      {data ? <Figures board={data} /> : <div className="h-[62px]" />}

      <div className="mb-3.5 flex flex-wrap items-center gap-2">
        {canReadAll && (
          <FilterChips
            value={whose}
            onChange={setWhose}
            chips={[
              { value: "mine", label: "Mine" },
              { value: "everyone", label: "Everyone" },
            ]}
          />
        )}
        <Select
          value={source}
          onValueChange={(v) => setSource(v as DealSource | typeof ALL)}
        >
          <SelectTrigger className="h-[38px] w-auto gap-1.5 font-semibold">
            <SelectValue>
              {source === ALL ? "Source" : SOURCE_LABELS[source]}
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>Any source</SelectItem>
            {(Object.keys(SOURCE_LABELS) as DealSource[]).map((s) => (
              <SelectItem key={s} value={s}>
                {SOURCE_LABELS[s]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          value={followUp}
          onValueChange={(v) => setFollowUp(v as FollowUpFilter | typeof ALL)}
        >
          <SelectTrigger className="h-[38px] w-auto gap-1.5 font-semibold">
            <SelectValue>
              {followUp === ALL ? "Follow-up" : FOLLOW_UP_LABELS[followUp]}
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>Any follow-up</SelectItem>
            {(Object.keys(FOLLOW_UP_LABELS) as FollowUpFilter[]).map((f) => (
              <SelectItem key={f} value={f}>
                {FOLLOW_UP_LABELS[f]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={sort} onValueChange={(v) => setSort(v as BoardSort)}>
          <SelectTrigger className="h-[38px] w-auto gap-1.5">
            <span className="text-muted-foreground">Sort:</span>
            <span className="font-semibold">{SORT_LABELS[sort]}</span>
          </SelectTrigger>
          <SelectContent>
            {(Object.keys(SORT_LABELS) as BoardSort[]).map((s) => (
              <SelectItem key={s} value={s}>
                {SORT_LABELS[s]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <span className="flex-1" />
        <label className="flex h-[38px] w-full items-center gap-2 rounded-md border bg-background px-3 text-muted-foreground sm:w-60">
          <Search className="size-3.5" aria-hidden />
          <input
            type="search"
            aria-label="Search deals"
            placeholder="Search deals"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="min-w-0 flex-1 bg-transparent text-sm text-foreground outline-none"
          />
        </label>
      </div>

      {data ? (
        <PipelineBoard
          board={data}
          canMove={canMove}
          canCreate={canCreate}
          onAdd={(stageId) => setQuickAdd({ stageId })}
          onLoadMore={loadMore}
          loadingMore={loadingMore}
        />
      ) : (
        <Loading />
      )}

      {canCreate && (
        <QuickAddDialog
          open={!!quickAdd}
          onOpenChange={(open) => !open && setQuickAdd(null)}
          storeId={activeStoreId}
          stages={pipeline.data.stages}
          stageId={quickAdd?.stageId}
          canAssignOthers={canReadAll}
          currentUserId={session?.user?.id ?? null}
        />
      )}
    </>
  );
}

/** One plain row of figures, the open total leading. */
function Figures({ board }: { board: Extract<Board, { isSetUp: true }> }) {
  const { wholeFromMinor } = useFormatMoney();
  const s = board.summary;
  const month = new Date(`${lagosToday()}T12:00:00Z`).toLocaleDateString(
    "en-GB",
    { month: "long", timeZone: "UTC" },
  );
  const plural = (n: number) => (n === 1 ? "deal" : "deals");

  return (
    <div className="mb-[18px] flex flex-wrap items-end gap-y-3">
      <div className="pr-7">
        <div className="text-[12.5px] text-muted-foreground">
          Open pipeline · {s.openCount} {plural(s.openCount)}
        </div>
        <div className="text-2xl font-semibold tracking-tight tabular-nums">
          {wholeFromMinor(s.openTotalMinor, board.currency)}
        </div>
      </div>
      <Figure label="Weighted">
        {wholeFromMinor(s.weightedMinor, board.currency)}
      </Figure>
      <Figure
        label={`Won in ${month} · ${s.wonThisMonthCount} ${plural(s.wonThisMonthCount)}`}
      >
        {wholeFromMinor(s.wonThisMonthMinor, board.currency)}
      </Figure>
      <Figure label="Due today">{s.dueToday}</Figure>
      <Figure label="Overdue" danger={s.overdue > 0}>
        {s.overdue}
      </Figure>
    </div>
  );
}

function Figure({
  label,
  danger,
  children,
}: {
  label: string;
  danger?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="border-l px-7">
      <div className="text-[12.5px] text-muted-foreground">{label}</div>
      <div
        className={
          danger
            ? "text-base font-semibold text-destructive tabular-nums"
            : "text-base font-semibold tabular-nums"
        }
      >
        {children}
      </div>
    </div>
  );
}
