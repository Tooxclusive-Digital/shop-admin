"use client";

import { useEffect, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { useQueryClient } from "@tanstack/react-query";
import {
  Activity,
  Archive,
  CheckCircle2,
  MoreHorizontal,
  Plus,
  Search,
  Settings2,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Button } from "@/shared/ui/button";
import { FormActionBar } from "@/shared/ui/form-action-bar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import Loading from "@/shared/ui/loading";
import PageHeader from "@/shared/ui/page-header";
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
  useStageMutations,
  useSetupPipeline,
} from "../hooks/use-pipeline";
import type {
  Board,
  BoardFilters,
  CardPile,
  BoardSort,
  DealListFilters,
  DealListSort,
  DealSource,
} from "../types/pipeline.type";
import { ALL_MONTHS, isMonth, monthName, thisMonth } from "../utils/months";
import { ActivityPanel } from "./activity-panel";
import { useDealActions } from "./deal-actions";
import { PhonePipelineSwitcher, PipelineSwitcher } from "./pipeline-switcher";
import { NewPipelineSheet } from "./new-pipeline-sheet";
import { DealList } from "./deal-list";
import { ANY as ALL, ARCHIVED, FilterMenu, type Whose } from "./filter-menu";
import { ARCHIVED_COLUMN, PipelineBoard } from "./pipeline-board";
import { DUE, PhoneBoard } from "./phone-board";
import { useIsPhone } from "../utils/use-is-phone";
import { QuickAddSheet } from "./quick-add-sheet";
import { TemplatePicker } from "./template-picker";

type View = "board" | "list";

/** Every control in the top row is a default button's height; a little
 *  more to press on a phone. */
const CONTROL = "h-9 max-md:h-10";

export function PipelineClient() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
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

  // The pipeline on screen lives in the address too; left out, the
  // store's first. The server answers with the one it picked.
  const pipelineParam = searchParams.get("pipeline");
  const pipeline = usePipeline(activeStoreId, pipelineParam);
  const setup = useSetupPipeline(activeStoreId);
  const stages = useMemo(
    () => pipeline.data?.stages ?? [],
    [pipeline.data?.stages],
  );
  const pipelineId = pipeline.data?.isSetUp ? pipeline.data.pipelineId : null;
  const pipelines = useMemo(
    () => pipeline.data?.pipelines ?? [],
    [pipeline.data?.pipelines],
  );
  const actions = useDealActions(stages, {
    storeId: activeStoreId,
    pipelines,
  });
  const stageMutations = useStageMutations(activeStoreId, pipelineId);
  const isPhone = useIsPhone();

  // What's on screen lives in the address, so a link (or a refresh) opens
  // the same thing.
  const setParams = (change: (params: URLSearchParams) => void) => {
    const params = new URLSearchParams(searchParams.toString());
    change(params);
    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, {
      scroll: false,
    });
  };

  // Only what's overdue or due today. In the address, so Home and an old
  // Follow-ups link can open on it.
  const attention = searchParams.get("due") === "1";
  const setAttention = (on: boolean) =>
    setParams((params) => {
      if (on) params.set("due", "1");
      else params.delete("due");
    });

  // A phone has what needs attention as a tab of its board, not a list.
  const view: View =
    searchParams.get("view") === "list" && !(isPhone && attention)
      ? "list"
      : "board";
  const listStage = searchParams.get("stage") ?? ALL;
  const go = (next: { view: View; stage?: string; pipeline?: string }) =>
    setParams((params) => {
      if (next.pipeline) params.set("pipeline", next.pipeline);
      if (next.view === "list") params.set("view", "list");
      else params.delete("view");
      if (next.view === "list" && next.stage && next.stage !== ALL) {
        params.set("stage", next.stage);
      } else {
        params.delete("stage");
      }
    });

  // The month the deals were opened in. Left out, any: a deal from last
  // month is still this month's work.
  const monthParam = searchParams.get("month");
  const month = isMonth(monthParam) ? monthParam : ALL_MONTHS;
  const setMonth = (next: string) =>
    setParams((params) => {
      if (next === ALL_MONTHS) params.delete("month");
      else params.set("month", next);
    });

  // The team's activity, over the board: for those who see every deal.
  const activityOpen = canReadAll && searchParams.get("activity") === "1";
  const setActivityOpen = (open: boolean) =>
    setParams((params) => {
      if (open) params.set("activity", "1");
      else params.delete("activity");
    });

  // Null until someone picks: permissions arrive after the first render,
  // so a default fixed then would open a manager's board on "Mine".
  const [whoseChoice, setWhose] = useState<Whose | null>(null);
  const whose = whoseChoice ?? (canReadAll ? "everyone" : "mine");
  const [source, setSource] = useState<DealSource | typeof ALL>(ALL);
  // The phone's tab; null until one is picked.
  const [phoneTab, setPhoneTab] = useState<string | null>(null);
  const [sort, setSort] = useState<BoardSort>("next_follow_up");
  const [listSort, setListSort] = useState<{
    sort: DealListSort;
    dir: "asc" | "desc";
  }>({ sort: "next_follow_up", dir: "asc" });
  const [search, setSearch] = useState("");
  const q = useDebounceValue(search.trim(), 250);

  const listStageType =
    listStage === ARCHIVED
      ? ARCHIVED
      : stages.find((s) => s.id === listStage)?.type;
  // Lost and archived deals have no follow-ups to filter by. Won ones do:
  // a restock check, a thank-you.
  const followUpApplies =
    view === "board" ||
    !(listStageType === "lost" || listStageType === ARCHIVED);

  const filters: BoardFilters | null = useMemo(
    () =>
      activeStoreId && pipelineId
        ? {
            storeId: activeStoreId,
            pipelineId,
            whose: canReadAll ? whose : "mine",
            ...(month !== ALL_MONTHS ? { month } : {}),
            ...(source !== ALL ? { source } : {}),
            ...(q ? { q } : {}),
            sort,
          }
        : null,
    [activeStoreId, pipelineId, canReadAll, whose, month, source, q, sort],
  );
  const dueFilters: BoardFilters | null = useMemo(
    () => (filters ? { ...filters, followUp: "due" } : null),
    [filters],
  );
  // Fetched in both views: the figures below either come from it. A phone
  // keeps the whole board, for its stage tabs' counts, and fetches what
  // needs attention as a tab of its own.
  const boardFilters = attention && !isPhone ? dueFilters : filters;
  const board = useBoard(boardFilters);
  const dueCount = board.data?.isSetUp
    ? board.data.summary.overdue + board.data.summary.dueToday
    : 0;
  // A phone opens on what needs attention, when anything does or a link
  // asks for it.
  const phoneOnDue =
    isPhone &&
    (phoneTab === DUE || (phoneTab === null && (attention || dueCount > 0)));
  const dueBoard = useBoard(phoneOnDue ? dueFilters : null);

  const listFilters: DealListFilters | null = useMemo(() => {
    if (!filters || view !== "list") return null;
    return {
      storeId: filters.storeId,
      pipelineId: filters.pipelineId,
      whose: filters.whose,
      ...(filters.month ? { month: filters.month } : {}),
      ...(filters.source ? { source: filters.source } : {}),
      ...(filters.q ? { q: filters.q } : {}),
      ...(followUpApplies && attention ? { followUp: "due" as const } : {}),
      ...(listStage === ARCHIVED
        ? { archived: true }
        : listStage !== ALL
          ? { stageId: listStage }
          : {}),
      sort: listSort.sort,
      dir: listSort.dir,
    };
  }, [filters, view, followUpApplies, attention, listStage, listSort]);

  const [newPipeline, setNewPipeline] = useState(false);
  const [quickAdd, setQuickAdd] = useState<{
    stageId: string | null;
    customerId?: string | null;
  } | null>(null);

  // ?add=1 opens the quick-add, with ?customer= picked: "New deal for
  // this customer" from a won deal's follow-up lands here.
  useEffect(() => {
    if (!canCreate || !pipeline.data?.isSetUp) return;
    if (searchParams.get("add") !== "1") return;
    setQuickAdd({ stageId: null, customerId: searchParams.get("customer") });
    const params = new URLSearchParams(searchParams.toString());
    params.delete("add");
    params.delete("customer");
    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, {
      scroll: false,
    });
  }, [canCreate, pipeline.data?.isSetUp, searchParams, router, pathname]);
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

  // The next page of any column: a stage's, live or closed, or the
  // archived one.
  const loadMore = async (columnKey: string, from = boardFilters) => {
    if (!from) return;
    const key = ["pipeline", "board", from];
    const current = qc.getQueryData<Board>(key);
    if (!current?.isSetUp) return;
    const isArchived = columnKey === ARCHIVED_COLUMN;
    const pile = isArchived
      ? current.archived
      : (current.stages.find((st) => st.id === columnKey) ??
        current.closedStages.find((st) => st.id === columnKey));
    if (!pile) return;
    setLoadingMore(columnKey);
    try {
      const page = await fetchColumnPage(axios, {
        ...from,
        ...(isArchived ? { archived: true } : { stageId: columnKey }),
        offset: pile.deals.length,
        limit: 25,
      });
      const extend = <C extends CardPile>(col: C): C => ({
        ...col,
        deals: [
          ...col.deals,
          ...page.deals.filter((d) => !col.deals.some((x) => x.id === d.id)),
        ],
        hasMore: page.hasMore,
      });
      qc.setQueryData<Board>(key, (prev) =>
        prev?.isSetUp
          ? {
              ...prev,
              stages: prev.stages.map((st) =>
                st.id === columnKey ? extend(st) : st,
              ),
              closedStages: prev.closedStages.map((st) =>
                st.id === columnKey ? extend(st) : st,
              ),
              archived: isArchived ? extend(prev.archived) : prev.archived,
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
  const won = stages.find((st) => st.type === "won");
  const lost = stages.find((st) => st.type === "lost");
  const clearFilters = () => {
    setWhose(null);
    setSource(ALL);
    // One change to the address: two would overwrite each other.
    setParams((params) => {
      params.delete("month");
      params.delete("stage");
    });
  };
  const narrowed =
    attention ||
    !!q ||
    source !== ALL ||
    month !== ALL_MONTHS ||
    (canReadAll && whose === "mine");

  return (
    // From md up the board's page is exactly the window's height, ending
    // just above the pinned figures (50px top bar, 22px padding, the
    // bar's 53px and a 10px gap), so the board fills it with no dead space
    // under it and the page never scrolls.
    <div
      className={cn(
        "flex flex-col",
        // The list is a table like the admin's others and scrolls with
        // the page.
        view === "board" && "md:h-[calc(100dvh-129px)]",
      )}
    >
      {/* One row: the title and pipeline, what needs attention, search,
          and everything else behind Filter, Activity and "⋯". On a phone,
          the title and Add deal, then the rest (the order classes move
          them; what needs attention is the first of the stage tabs). */}
      <div className="mb-[18px] flex flex-wrap items-center justify-end gap-2 max-md:mb-3">
        <h1 className="text-xl font-semibold tracking-tight text-foreground md:text-[1.375rem]">
          Pipeline
        </h1>
        {/* With one pipeline there's nothing to switch to. */}
        {pipelineId && pipelines.length > 1 && (
          <>
            <div className="min-w-0 max-md:hidden">
              <PipelineSwitcher
                pipelines={pipelines}
                currentId={pipelineId}
                storeName={storeName}
                currency={data?.currency}
                onPick={(id) => go({ view, pipeline: id })}
              />
            </div>
            <div className="min-w-0 md:hidden">
              <PhonePipelineSwitcher
                pipelines={pipelines}
                currentId={pipelineId}
                currency={data?.currency}
                canManage={canSettings}
                onPick={(id) => go({ view, pipeline: id })}
                onNewPipeline={() => setNewPipeline(true)}
              />
            </div>
          </>
        )}
        <span aria-hidden className="flex-1" />
        <span aria-hidden className="order-2 h-0 basis-full md:hidden" />
        {followUpApplies && (dueCount > 0 || attention) && (
          <Button
            variant="outline"
            aria-pressed={attention}
            onClick={() => setAttention(!attention)}
            className={cn(
              "tabular-nums max-md:hidden",
              attention &&
                "border-primary bg-primary/10 text-primary hover:bg-primary/15 hover:text-primary",
            )}
          >
            {`Needs attention (${dueCount})`}
          </Button>
        )}
        <label
          className={cn(
            "flex min-w-0 flex-1 items-center gap-2 rounded-md border bg-background px-3 text-muted-foreground shadow-xs max-md:order-3 md:max-w-52 md:basis-28",
            CONTROL,
          )}
        >
          <Search className="size-3.5 shrink-0" aria-hidden />
          <input
            type="search"
            aria-label="Search deals"
            placeholder={isPhone ? "Search" : "Search deals"}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="min-w-0 flex-1 bg-transparent text-sm text-foreground outline-none"
          />
        </label>
        <FilterMenu
          className={cn(CONTROL, "max-md:order-3")}
          view={view}
          whose={canReadAll ? whose : null}
          onWhose={setWhose}
          month={month}
          onMonth={setMonth}
          source={source}
          onSource={setSource}
          sort={sort}
          onSort={setSort}
          stage={listStage}
          stages={stages}
          onStage={(stage) => go({ view: "list", stage })}
          onClear={clearFilters}
        />
        {canReadAll && (
          <Button
            variant="outline"
            className={cn(CONTROL, "max-md:order-3")}
            onClick={() => setActivityOpen(true)}
          >
            <Activity />
            {/* A small laptop keeps the row to one line with the icon. */}
            <span className="md:max-xl:sr-only">Activity</span>
          </Button>
        )}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="outline"
              aria-label="More actions"
              className={cn(CONTROL, "px-2.5 max-md:order-3")}
            >
              <MoreHorizontal />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-52">
            <DropdownMenuRadioGroup
              className="max-md:hidden"
              value={view}
              onValueChange={(v) => go({ view: v as View })}
            >
              <DropdownMenuRadioItem value="board">Board</DropdownMenuRadioItem>
              <DropdownMenuRadioItem value="list">List</DropdownMenuRadioItem>
            </DropdownMenuRadioGroup>
            <DropdownMenuSeparator className="max-md:hidden" />
            {won && (
              <DropdownMenuItem
                className="max-md:hidden"
                onSelect={() => go({ view: "list", stage: won.id })}
              >
                <CheckCircle2 />
                {won.name} deals
              </DropdownMenuItem>
            )}
            {lost && (
              <DropdownMenuItem
                className="max-md:hidden"
                onSelect={() => go({ view: "list", stage: lost.id })}
              >
                <XCircle />
                {lost.name} deals
              </DropdownMenuItem>
            )}
            <DropdownMenuItem
              className="max-md:hidden"
              onSelect={() => go({ view: "list", stage: ARCHIVED })}
            >
              <Archive />
              Archived deals
            </DropdownMenuItem>
            {canSettings && (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={() => setNewPipeline(true)}>
                  <Plus />
                  New pipeline
                </DropdownMenuItem>
                <DropdownMenuItem
                  onSelect={() =>
                    router.push(
                      `/sales/pipeline/settings${pipelineId ? `?pipeline=${pipelineId}` : ""}`,
                    )
                  }
                >
                  <Settings2 />
                  Pipelines and stages
                </DropdownMenuItem>
              </>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
        {canCreate && (
          <Button
            className={cn(CONTROL, "max-md:order-1")}
            onClick={() => setQuickAdd({ stageId: null })}
            aria-keyshortcuts="n"
            title="Add deal (N)"
            data-tour="pipeline-add-deal"
          >
            <Plus />
            Add deal
          </Button>
        )}
      </div>

      <div className="md:min-h-0 md:flex-1">
        {view === "list" ? (
          listFilters && (
            <DealList
              // A new set of deals starts with nothing ticked; a new sort
              // of the same ones keeps what's ticked.
              key={JSON.stringify({ ...listFilters, sort: 0, dir: 0 })}
              filters={listFilters}
              stages={stages}
              actions={actions}
              storeId={activeStoreId}
              canMove={canMove}
              canReadAll={canReadAll}
              onSort={(s, dir) => setListSort({ sort: s, dir })}
            />
          )
        ) : data && isPhone ? (
          <PhoneBoard
            board={data}
            due={{
              count: dueCount,
              board: dueBoard.data?.isSetUp ? dueBoard.data : null,
            }}
            tab={phoneOnDue ? DUE : (phoneTab ?? "")}
            onTab={setPhoneTab}
            actions={actions}
            canMove={canMove}
            onLoadMore={(key) =>
              loadMore(key, phoneOnDue ? dueFilters : boardFilters)
            }
            loadingMore={loadingMore}
          />
        ) : data ? (
          <PipelineBoard
            board={data}
            actions={actions}
            canMove={canMove}
            canCreate={canCreate}
            onAdd={(stageId) => setQuickAdd({ stageId })}
            onLoadMore={loadMore}
            loadingMore={loadingMore}
            narrowed={narrowed}
            editing={
              canSettings ? { stages, mutations: stageMutations } : undefined
            }
          />
        ) : (
          <Loading />
        )}
      </div>

      {/* The pipeline's figures, pinned to the foot of the window like a
          form's save bar, so the top stays quiet. The left edge follows
          the sidebar, which narrows to the icon rail on some pages; the
          page is sized to end above it, so it needs no spacer. A phone
          has each stage's total instead. */}
      {data && (
        <FormActionBar
          className="max-md:hidden md:left-[var(--admin-main-ml,208px)]"
          contentClassName="h-[52px] py-0 pr-3 sm:pr-5"
          spacerClassName={view === "board" ? "hidden" : "max-md:hidden"}
        >
          <Figures board={data} />
        </FormActionBar>
      )}

      {canReadAll && (
        <ActivityPanel
          open={activityOpen}
          onOpenChange={setActivityOpen}
          storeId={activeStoreId}
        />
      )}

      {actions.dialogs}

      {canSettings && (
        <NewPipelineSheet
          open={newPipeline}
          onOpenChange={setNewPipeline}
          storeId={activeStoreId}
          storeName={storeName}
          templates={pipeline.data.templates}
          pipelines={pipelines}
          defaultTemplateKey={
            pipelines.find((p) => p.id === pipelineId)?.templateKey
          }
          onCreated={(id) => go({ view, pipeline: id })}
        />
      )}

      {canCreate && (
        <QuickAddSheet
          open={!!quickAdd}
          onOpenChange={(open) => !open && setQuickAdd(null)}
          storeId={activeStoreId}
          pipelineId={pipelineId}
          stages={pipeline.data.stages}
          stageId={quickAdd?.stageId}
          customerId={quickAdd?.customerId}
          // On an earlier month, a deal added goes to that month.
          openedMonth={
            month !== ALL_MONTHS && month < thisMonth() ? month : null
          }
          canAssignOthers={canReadAll}
          currentUserId={session?.user?.id ?? null}
        />
      )}
    </div>
  );
}

/**
 * The pipeline's figures as one line: the number bold, what it is in grey.
 * A narrow window scrolls the line sideways rather than stacking it.
 */
function Figures({ board }: { board: Extract<Board, { isSetUp: true }> }) {
  const { wholeFromMinor } = useFormatMoney();
  const s = board.summary;
  // A month's figures are its deals': won means won from them, whenever.
  const won = board.month
    ? `won from ${monthName(board.month)}'s deals`
    : `won in ${monthName(thisMonth())}`;

  return (
    <dl className="no-scrollbar flex min-w-0 items-baseline gap-x-5 overflow-x-auto text-sm whitespace-nowrap text-muted-foreground">
      <Figure
        label="Open pipeline"
        value={wholeFromMinor(s.openTotalMinor, board.currency)}
      >
        open · {s.openCount} {s.openCount === 1 ? "deal" : "deals"}
      </Figure>
      <Figure
        label="Weighted"
        value={wholeFromMinor(s.weightedMinor, board.currency)}
      >
        weighted
      </Figure>
      <Figure
        label={won.charAt(0).toUpperCase() + won.slice(1)}
        value={wholeFromMinor(s.wonThisMonthMinor, board.currency)}
      >
        {won}
      </Figure>
    </dl>
  );
}

function Figure({
  label,
  value,
  children,
}: {
  label: string;
  value: string;
  children: React.ReactNode;
}) {
  return (
    <div className="border-l pl-5 first:border-l-0 first:pl-0">
      <dt className="sr-only">{label}</dt>
      <dd>
        <span className="font-semibold text-foreground tabular-nums">
          {value}
        </span>{" "}
        {children}
      </dd>
    </div>
  );
}
