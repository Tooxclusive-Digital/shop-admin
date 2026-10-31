"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { useQueryClient } from "@tanstack/react-query";
import {
  Archive,
  CheckCircle2,
  Kanban,
  List,
  MoreHorizontal,
  Plus,
  Search,
  Settings2,
  User,
  Users,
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
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import Loading from "@/shared/ui/loading";
import PageHeader from "@/shared/ui/page-header";
import { FilterChips } from "@/shared/ui/filter-chips";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/shared/ui/tooltip";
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
  FollowUpFilter,
} from "../types/pipeline.type";
import { lagosToday } from "../utils/follow-up-dates";
import { ALL_MONTHS, isMonth, monthName, thisMonth } from "../utils/months";
import { MonthPicker } from "./month-picker";
import { useDealActions } from "./deal-actions";
import { PhonePipelineSwitcher, PipelineSwitcher } from "./pipeline-switcher";
import { NewPipelineSheet } from "./new-pipeline-sheet";
import { DealList } from "./deal-list";
import { ANY as ALL, ARCHIVED, FilterMenu } from "./filter-menu";
import { ARCHIVED_COLUMN, PipelineBoard } from "./pipeline-board";
import { PhoneBoard } from "./phone-board";
import { useIsPhone } from "../utils/use-is-phone";
import { QuickAddSheet } from "./quick-add-sheet";
import { TemplatePicker } from "./template-picker";

type View = "board" | "list";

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

  // The view and the list's stage live in the address, so a link (or a
  // refresh) opens the same thing.
  const view: View = searchParams.get("view") === "list" ? "list" : "board";
  const listStage = searchParams.get("stage") ?? ALL;
  const go = (next: { view: View; stage?: string; pipeline?: string }) => {
    const params = new URLSearchParams(searchParams.toString());
    if (next.pipeline) params.set("pipeline", next.pipeline);
    if (next.view === "list") params.set("view", "list");
    else params.delete("view");
    if (next.view === "list" && next.stage && next.stage !== ALL) {
      params.set("stage", next.stage);
    } else {
      params.delete("stage");
    }
    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, {
      scroll: false,
    });
  };

  // The month lives in the address too. Left out, this month: the board
  // always opens on what came in lately, however many deals are behind.
  const monthParam = searchParams.get("month");
  const month =
    monthParam === ALL_MONTHS
      ? ALL_MONTHS
      : isMonth(monthParam)
        ? monthParam
        : thisMonth();
  const setMonth = (next: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (next === thisMonth()) params.delete("month");
    else params.set("month", next);
    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, {
      scroll: false,
    });
  };

  // Null until someone picks: permissions arrive after the first render,
  // so a default fixed then would open a manager's board on "Mine".
  const [whoseChoice, setWhose] = useState<"mine" | "everyone" | null>(null);
  const whose = whoseChoice ?? (canReadAll ? "everyone" : "mine");
  const [source, setSource] = useState<DealSource | typeof ALL>(ALL);
  const [followUp, setFollowUp] = useState<FollowUpFilter | typeof ALL>(ALL);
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
  // Won, lost and archived deals have no follow-ups to filter by.
  const followUpApplies =
    view === "board" ||
    !(
      listStageType === "won" ||
      listStageType === "lost" ||
      listStageType === ARCHIVED
    );

  const filters: BoardFilters | null = useMemo(
    () =>
      activeStoreId && pipelineId
        ? {
            storeId: activeStoreId,
            pipelineId,
            whose: canReadAll ? whose : "mine",
            ...(month !== ALL_MONTHS ? { month } : {}),
            ...(source !== ALL ? { source } : {}),
            ...(followUp !== ALL ? { followUp } : {}),
            ...(q ? { q } : {}),
            sort,
          }
        : null,
    [
      activeStoreId,
      pipelineId,
      canReadAll,
      whose,
      month,
      source,
      followUp,
      q,
      sort,
    ],
  );
  // Fetched in both views: the figures above either come from it.
  const board = useBoard(filters);

  const listFilters: DealListFilters | null = useMemo(() => {
    if (!filters || view !== "list") return null;
    return {
      storeId: filters.storeId,
      whose: filters.whose,
      ...(filters.month ? { month: filters.month } : {}),
      ...(filters.source ? { source: filters.source } : {}),
      ...(filters.q ? { q: filters.q } : {}),
      ...(followUpApplies && filters.followUp
        ? { followUp: filters.followUp }
        : {}),
      ...(listStage === ARCHIVED
        ? { archived: true }
        : listStage !== ALL
          ? { stageId: listStage }
          : {}),
      sort: listSort.sort,
      dir: listSort.dir,
    };
  }, [filters, view, followUpApplies, listStage, listSort]);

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
  const loadMore = async (columnKey: string) => {
    if (!filters) return;
    const key = ["pipeline", "board", filters];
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
        ...filters,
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
      {/* The title and every control on one row, so the board gets the
          height. On a phone, as in the mockup: the title and Add deal,
          then the figures in a line, then the controls (the order classes
          move them; the board/list switch and the stage choice in the
          "⋯" menu give way to the phone board's stage tabs). */}
      <div className="mb-[22px] flex flex-wrap items-center gap-2">
        <h1 className="text-xl font-semibold tracking-tight text-foreground md:text-[1.375rem]">
          Pipeline
        </h1>
        {pipelineId && (
          <div className="ml-1 max-md:hidden">
            <PipelineSwitcher
              pipelines={pipelines}
              currentId={pipelineId}
              storeName={storeName}
              currency={data?.currency}
              onPick={(id) => go({ view, pipeline: id })}
            />
          </div>
        )}
        <MonthPicker
          className="max-md:order-3"
          value={month}
          onChange={setMonth}
        />
        <span aria-hidden className="flex-1" />
        <span aria-hidden className="order-2 h-0 basis-full md:hidden" />
        {data && (
          <PhoneFigures
            board={data}
            className="order-2 -mt-1 mb-1 basis-full md:hidden"
          />
        )}
        {pipelineId && (
          <div className="order-2 mb-1 basis-full md:hidden">
            <PhonePipelineSwitcher
              pipelines={pipelines}
              currentId={pipelineId}
              currency={data?.currency}
              canManage={canSettings}
              onPick={(id) => go({ view, pipeline: id })}
              onNewPipeline={() => setNewPipeline(true)}
            />
          </div>
        )}
        <FilterChips
          className="max-md:hidden"
          iconOnly
          compact
          value={view}
          onChange={(v) => go({ view: v, stage: listStage })}
          chips={[
            { value: "board", label: "Board", icon: <Kanban /> },
            { value: "list", label: "List", icon: <List /> },
          ]}
        />
        {canReadAll && (
          <FilterChips
            className="max-md:order-3"
            iconOnly
            compact
            value={whose}
            onChange={setWhose}
            chips={[
              {
                value: "mine",
                label: "Deals I own or am on",
                icon: <User />,
              },
              { value: "everyone", label: "Everyone's deals", icon: <Users /> },
            ]}
          />
        )}
        <FilterMenu
          className="max-md:order-3"
          view={view}
          sort={sort}
          onSort={setSort}
          followUpApplies={followUpApplies}
          followUp={followUp}
          onFollowUp={setFollowUp}
          source={source}
          onSource={setSource}
          stage={listStage}
          stages={stages}
          onStage={(stage) => go({ view: "list", stage })}
        />
        <label className="flex h-[38px] min-w-0 flex-1 items-center gap-2 rounded-md border bg-background px-3 text-muted-foreground max-md:order-3 md:w-52 md:flex-none">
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
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="outline"
              size="icon"
              aria-label="More"
              className="size-[38px] max-md:order-3"
            >
              <MoreHorizontal />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-52">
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
                <DropdownMenuSeparator className="max-md:hidden" />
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
            className="h-[38px] max-md:order-1"
            onClick={() => setQuickAdd({ stageId: null })}
          >
            <Plus />
            Add deal
            <kbd className="rounded bg-white/20 px-1.5 font-sans text-[11px] font-semibold max-md:hidden">
              N
            </kbd>
          </Button>
        )}
      </div>

      {data && (
        <OtherMonths
          board={data}
          searching={!!q}
          onShowAll={() => setMonth(ALL_MONTHS)}
        />
      )}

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
            actions={actions}
            canMove={canMove}
            onLoadMore={loadMore}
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
          the sidebar, which narrows in Sales view; the page is sized to
          end above it, so it needs no spacer. A phone shows the figures
          under the title instead. New pipeline and Manage pipelines sit
          at the left, as Bigin's "+" does: the right end is under the
          Zuri button. */}
      {data && (
        <FormActionBar
          className="max-md:hidden md:left-[var(--admin-main-ml,232px)]"
          contentClassName="h-[52px] py-0 pr-3 sm:pr-5"
          spacerClassName={view === "board" ? "hidden" : "max-md:hidden"}
        >
          {canSettings && (
            <>
              <div className="-ml-1.5 flex shrink-0 items-center gap-0.5">
                <FooterLink
                  onClick={() => setNewPipeline(true)}
                  label="New pipeline"
                >
                  <Plus />
                </FooterLink>
                <FooterLink
                  href={`/sales/pipeline/settings${pipelineId ? `?pipeline=${pipelineId}` : ""}`}
                  label="Manage pipelines"
                >
                  <Settings2 />
                </FooterLink>
              </div>
              <span aria-hidden className="h-4 w-px shrink-0 bg-border" />
            </>
          )}
          <Figures board={data} />
        </FormActionBar>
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

/** An icon in the footer, named in a tooltip: a link, or an action. */
function FooterLink({
  href,
  onClick,
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
} & (
  { href: string; onClick?: never } | { onClick: () => void; href?: never }
)) {
  const className =
    "size-7 text-muted-foreground hover:text-foreground [&_svg]:size-4";
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        {href ? (
          <Button asChild variant="ghost" size="icon" className={className}>
            <Link href={href} aria-label={label}>
              {children}
            </Link>
          </Button>
        ) : (
          <Button
            variant="ghost"
            size="icon"
            className={className}
            aria-label={label}
            onClick={onClick}
          >
            {children}
          </Button>
        )}
      </TooltipTrigger>
      <TooltipContent side="top">{label}</TooltipContent>
    </Tooltip>
  );
}

/**
 * The pipeline's figures as one line: the number bold, what it is in grey.
 * Overdue turns red when there is any. A narrow window scrolls the line
 * sideways rather than stacking it.
 */
function Figures({ board }: { board: Extract<Board, { isSetUp: true }> }) {
  const { wholeFromMinor } = useFormatMoney();
  const s = board.summary;
  const month = new Date(`${lagosToday()}T12:00:00Z`).toLocaleDateString(
    "en-GB",
    { month: "long", timeZone: "UTC" },
  );
  const plural = (n: number) => (n === 1 ? "deal" : "deals");
  // A month's figures are its deals': won means won from them, whenever.
  const shown = board.month ? monthName(board.month) : null;

  return (
    <dl className="no-scrollbar flex min-w-0 items-baseline gap-x-5 overflow-x-auto text-[14.5px] whitespace-nowrap text-muted-foreground">
      {shown && s.openedCount !== null && (
        <Figure label={`Opened in ${shown}`} value={String(s.openedCount)}>
          {plural(s.openedCount)} opened in {shown}
        </Figure>
      )}
      <Figure
        label="Open pipeline"
        value={wholeFromMinor(s.openTotalMinor, board.currency)}
      >
        open · {s.openCount} {plural(s.openCount)}
      </Figure>
      <Figure
        label="Weighted"
        value={wholeFromMinor(s.weightedMinor, board.currency)}
      >
        weighted
      </Figure>
      {shown ? (
        <Figure
          label={`Won from ${shown}'s deals`}
          value={wholeFromMinor(s.wonThisMonthMinor, board.currency)}
        >
          won · {s.wonThisMonthCount} {plural(s.wonThisMonthCount)}
        </Figure>
      ) : (
        <Figure
          label={`Won in ${month}`}
          value={wholeFromMinor(s.wonThisMonthMinor, board.currency)}
        >
          won in {month}
        </Figure>
      )}
      <Figure label="Due today" value={String(s.dueToday)}>
        due today
      </Figure>
      <Figure label="Overdue" value={String(s.overdue)} danger={s.overdue > 0}>
        overdue
      </Figure>
    </dl>
  );
}

function Figure({
  label,
  value,
  danger,
  children,
}: {
  label: string;
  value: string;
  danger?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="border-l pl-5 first:border-l-0 first:pl-0">
      <dt className="sr-only">{label}</dt>
      <dd>
        <span
          className={
            danger
              ? "font-semibold text-destructive tabular-nums"
              : "font-semibold text-foreground tabular-nums"
          }
        >
          {value}
        </span>{" "}
        {children}
      </dd>
    </div>
  );
}

/**
 * Live deals the month leaves out, one click from the whole board. At the
 * start of a month that's most of the work; while searching, matches
 * from other months.
 */
function OtherMonths({
  board,
  searching,
  onShowAll,
}: {
  board: Extract<Board, { isSetUp: true }>;
  searching: boolean;
  onShowAll: () => void;
}) {
  const n = board.otherMonthsOpen;
  const current = board.month === thisMonth();
  if (!board.month || !n || (!current && !searching)) return null;
  const deals = `${n} ${n === 1 ? "open deal" : "open deals"}`;
  return (
    <p className="-mt-3 mb-3 text-[13px] text-muted-foreground">
      {searching
        ? `${n} more ${n === 1 ? "open deal matches" : "open deals match"} in other months.`
        : `${deals} from before ${monthName(board.month)}.`}{" "}
      <button
        type="button"
        onClick={onShowAll}
        className="font-semibold text-primary hover:underline"
      >
        Show all deals
      </button>
    </p>
  );
}

/** The phone's one line of figures: open, overdue (red when any), due today. */
function PhoneFigures({
  board,
  className,
}: {
  board: Extract<Board, { isSetUp: true }>;
  className?: string;
}) {
  const { wholeFromMinor } = useFormatMoney();
  const s = board.summary;
  return (
    <p className={cn("text-[13px] text-muted-foreground", className)}>
      <span className="font-semibold text-foreground tabular-nums">
        {wholeFromMinor(s.openTotalMinor, board.currency)}
      </span>{" "}
      open ·{" "}
      <span
        className={s.overdue > 0 ? "font-semibold text-destructive" : undefined}
      >
        {s.overdue} overdue
      </span>{" "}
      · {s.dueToday} due today
    </p>
  );
}
