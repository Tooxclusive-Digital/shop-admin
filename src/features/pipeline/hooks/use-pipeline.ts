"use client";

import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";
import { useSession } from "next-auth/react";
import { toast } from "sonner";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import {
  addCollaboratorApi,
  applyTemplateApi,
  archiveDealApi,
  archivePipelineApi,
  setWebsiteLeadsApi,
  archiveStageApi,
  bulkDealsApi,
  completeFollowUpApi,
  createActivityApi,
  attachDealQuoteApi,
  createDealQuoteApi,
  fetchAttachableQuotes,
  fetchTeamActivity,
  type TeamActivityFilters,
  fetchQuoteDealOptions,
  newDealFromQuoteApi,
  createDealApi,
  createPipelineApi,
  createStageApi,
  fetchActivities,
  fetchAssignableUsers,
  fetchBoard,
  fetchCustomerMatch,
  fetchDeal,
  fetchDealList,
  fetchFollowUps,
  fetchFollowUpsDueCount,
  fetchPipeline,
  fetchRemovedStages,
  moveDealApi,
  refreshDealPricesApi,
  removeCollaboratorApi,
  renamePipelineApi,
  reorderPipelinesApi,
  replaceDealProductsApi,
  reorderStagesApi,
  restoreDealApi,
  restoreStageApi,
  setupPipelineApi,
  snoozeDealApi,
  snoozeFollowUpApi,
  undoMoveApi,
  updateDealApi,
  updateStageApi,
  type DealQuoteInput,
  type FollowUpDone,
  type NewActivity,
  type StagePatch,
} from "../api/pipeline.api";
import type {
  Board,
  BoardFilters,
  BulkDealsInput,
  CardPile,
  CreateDealInput,
  DealCard,
  DealListFilters,
  DealListPage,
  DealProductInput,
  FollowUpFilters,
  FollowUpPage,
  MoveDealInput,
  Pipeline,
  Stage,
  StageType,
  TimelineTab,
  UpdateDealInput,
  WebsiteLeads,
} from "../types/pipeline.type";

/** The backend's message, not axios's "Request failed with status 400". */
export function apiMessage(err: unknown, fallback: string): string {
  const message = (
    err as { response?: { data?: { error?: { message?: unknown } } } }
  )?.response?.data?.error?.message;
  if (Array.isArray(message)) return String(message[0] ?? fallback);
  if (typeof message === "string" && message) return message;
  return err instanceof Error && !("response" in err) ? err.message : fallback;
}

export function isConflict(err: unknown) {
  return (err as { response?: { status?: number } })?.response?.status === 409;
}

const keys = {
  all: ["pipeline"] as const,
  // A store's pipelines; then one pipeline's stages ("first" when the
  // page didn't name one).
  pipelinesOf: (storeId: string | null) =>
    ["pipeline", "stages", storeId] as const,
  pipeline: (storeId: string | null, pipelineId?: string | null) =>
    ["pipeline", "stages", storeId, pipelineId ?? "first"] as const,
  removedStages: (pipelineId: string | null) =>
    ["pipeline", "removed-stages", pipelineId] as const,
  board: ["pipeline", "board"] as const,
  boardFor: (filters: BoardFilters) => ["pipeline", "board", filters] as const,
  // Under the board's key, so everything that refreshes the board after
  // a change refreshes the list too.
  list: ["pipeline", "board", "list"] as const,
  listFor: (filters: DealListFilters) =>
    ["pipeline", "board", "list", filters] as const,
  // Under the board's key too: a move, a snooze or a tick anywhere
  // changes what's due.
  followUps: ["pipeline", "board", "follow-ups"] as const,
  followUpsFor: (filters: FollowUpFilters) =>
    ["pipeline", "board", "follow-ups", "list", filters] as const,
  followUpsDue: ["pipeline", "board", "follow-ups", "due-count"] as const,
  deal: (dealId: string) => ["pipeline", "deal", dealId] as const,
  activities: (dealId: string) => ["pipeline", "activities", dealId] as const,
  timeline: (dealId: string, tab: TimelineTab) =>
    ["pipeline", "activities", dealId, tab] as const,
};

function useEnabled() {
  const { data: session } = useSession();
  return !!session?.backendTokens?.accessToken;
}

// ---------------- Reads ----------------

/** The store's pipelines and one's stages: the one named, or the first. */
export function usePipeline(
  storeId: string | null,
  pipelineId?: string | null,
) {
  const axios = useAxiosAuth();
  const enabled = useEnabled() && !!storeId;
  return useQuery({
    queryKey: keys.pipeline(storeId, pipelineId),
    enabled,
    queryFn: () => fetchPipeline(axios, storeId!, pipelineId),
    // Keep the old pipeline on screen while a switch loads.
    placeholderData: (prev) => prev,
  });
}

export function useRemovedStages(pipelineId: string | null) {
  const axios = useAxiosAuth();
  return useQuery({
    queryKey: keys.removedStages(pipelineId),
    enabled: useEnabled() && !!pipelineId,
    queryFn: () => fetchRemovedStages(axios, pipelineId!),
  });
}

/**
 * How teammates' changes reach an open board, list or deal: a refetch
 * every minute while the tab is visible (none in the background), on top
 * of React Query's refetch when the tab gets focus back. Cheaper than a
 * push for every move, and the version check already stops anyone saving
 * over a change they haven't seen.
 */
const LIVE = {
  refetchInterval: 60_000,
  refetchIntervalInBackground: false,
} as const;

export function useBoard(filters: BoardFilters | null) {
  const axios = useAxiosAuth();
  const enabled = useEnabled() && !!filters?.storeId;
  return useQuery({
    queryKey: keys.boardFor(filters ?? { storeId: "" }),
    enabled,
    queryFn: () => fetchBoard(axios, filters!),
    // Keep the old board on screen while a filter change loads, rather
    // than flashing a spinner over every column.
    placeholderData: (prev) => prev,
    ...LIVE,
  });
}

export const DEAL_LIST_PAGE = 100;

/** One page of the list, as the table pages it (offset and limit). */
export function useDealList(
  filters: DealListFilters | null,
  page: { pageIndex: number; pageSize: number },
) {
  const axios = useAxiosAuth();
  const enabled = useEnabled() && !!filters?.storeId;
  const offset = page.pageIndex * page.pageSize;
  return useQuery({
    queryKey: [
      ...keys.listFor(filters ?? { storeId: "" }),
      offset,
      page.pageSize,
    ],
    enabled,
    queryFn: () =>
      fetchDealList(axios, { ...filters!, offset, limit: page.pageSize }),
    // Keep the page on screen while the next one loads.
    placeholderData: (prev) => prev,
    ...LIVE,
  });
}

export const FOLLOW_UPS_PAGE = 50;

/** One page of a store's follow-ups, as the table pages it. */
export function useFollowUps(
  filters: FollowUpFilters,
  page: { pageIndex: number; pageSize: number },
) {
  const axios = useAxiosAuth();
  const offset = page.pageIndex * page.pageSize;
  return useQuery({
    queryKey: [...keys.followUpsFor(filters), offset, page.pageSize],
    // Waits for the store switcher's store rather than listing every one.
    enabled: useEnabled() && !!filters.storeId,
    queryFn: () =>
      fetchFollowUps(axios, { ...filters, offset, limit: page.pageSize }),
    placeholderData: (prev) => prev,
    ...LIVE,
  });
}

/** Yours due today, overdue included, in the store the switcher is on:
 *  the sidebar's badge, matching the Follow-ups page. */
export function useFollowUpsDueCount(enabled: boolean) {
  const axios = useAxiosAuth();
  const { activeStoreId } = useStoreScope();
  return useQuery({
    queryKey: [...keys.followUpsDue, activeStoreId],
    enabled: useEnabled() && enabled && !!activeStoreId,
    queryFn: () => fetchFollowUpsDueCount(axios, activeStoreId!),
    staleTime: 60_000,
  });
}

export function useDeal(dealId: string) {
  const axios = useAxiosAuth();
  return useQuery({
    queryKey: keys.deal(dealId),
    enabled: useEnabled(),
    queryFn: () => fetchDeal(axios, dealId),
    ...LIVE,
  });
}

/**
 * A deal named elsewhere (the quote it was made for). Quiet: no retries
 * and no polling, and a deal this person can't see simply isn't shown.
 */
export function useLinkedDeal(dealId: string | null, enabled: boolean) {
  const axios = useAxiosAuth();
  return useQuery({
    queryKey: keys.deal(dealId ?? ""),
    enabled: useEnabled() && !!dealId && enabled,
    queryFn: () => fetchDeal(axios, dealId!),
    retry: false,
  });
}

/** One of the deal timeline's tabs, newest first, with each tab's count. */
export function useDealActivities(
  dealId: string,
  tab: TimelineTab = "timeline",
) {
  const axios = useAxiosAuth();
  return useInfiniteQuery({
    queryKey: keys.timeline(dealId, tab),
    enabled: useEnabled(),
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) => fetchActivities(axios, dealId, tab, pageParam),
    getNextPageParam: (last) =>
      last.hasMore
        ? last.activities[last.activities.length - 1]?.occurredAt
        : undefined,
    ...LIVE,
  });
}

/**
 * What the team logged across a store's deals, newest first, fifty at a
 * time: for owners and managers.
 */
export function useTeamActivity(filters: TeamActivityFilters | null) {
  const axios = useAxiosAuth();
  return useInfiniteQuery({
    queryKey: ["pipeline", "board", "team-activity", filters],
    enabled: useEnabled() && !!filters,
    initialPageParam: 0,
    queryFn: ({ pageParam }) => fetchTeamActivity(axios, filters!, pageParam),
    getNextPageParam: (last, pages) =>
      last.hasMore
        ? pages.reduce((n, p) => n + p.activities.length, 0)
        : undefined,
    ...LIVE,
  });
}

export function useAssignableUsers(storeId: string | null) {
  const axios = useAxiosAuth();
  return useQuery({
    queryKey: ["pipeline", "assignable", storeId],
    enabled: useEnabled() && !!storeId,
    queryFn: () => fetchAssignableUsers(axios, storeId!),
    staleTime: 5 * 60 * 1000,
  });
}

export function useCustomerMatch(storeId: string | null, phone: string) {
  const axios = useAxiosAuth();
  const digits = phone.replace(/\D/g, "");
  return useQuery({
    queryKey: ["pipeline", "customer-match", storeId, digits],
    enabled: useEnabled() && !!storeId && digits.length >= 7,
    queryFn: () => fetchCustomerMatch(axios, storeId!, phone),
    staleTime: 60 * 1000,
  });
}

// ---------------- Pipeline settings ----------------

export function useSetupPipeline(storeId: string | null) {
  const axios = useAxiosAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (templateKey: string) =>
      setupPipelineApi(axios, storeId!, templateKey),
    onSuccess: () => refreshPipelines(qc, storeId),
    onError: (err) =>
      toast.error(apiMessage(err, "Couldn't set up the pipeline")),
  });
}

/** Everything that shows a store's pipelines or stages, after a change. */
function refreshPipelines(qc: QueryClient, storeId: string | null) {
  qc.invalidateQueries({ queryKey: keys.pipelinesOf(storeId) });
  qc.invalidateQueries({ queryKey: ["pipeline", "removed-stages"] });
  qc.invalidateQueries({ queryKey: keys.board });
}

/** Adding, renaming, reordering and archiving pipelines, and templates. */
export function usePipelineMutations(storeId: string | null) {
  const axios = useAxiosAuth();
  const qc = useQueryClient();
  const onSuccess = () => refreshPipelines(qc, storeId);
  const onError = (fallback: string) => (err: unknown) =>
    toast.error(apiMessage(err, fallback));

  return {
    createPipeline: useMutation({
      mutationFn: (p: {
        name: string;
        templateKey?: string;
        copyFromPipelineId?: string;
      }) => createPipelineApi(axios, { ...p, storeId: storeId! }),
      onSuccess,
      onError: onError("Couldn't add the pipeline"),
    }),
    renamePipeline: useMutation({
      mutationFn: (p: { pipelineId: string; name: string }) =>
        renamePipelineApi(axios, p.pipelineId, p.name),
      onSuccess,
      onError: onError("Couldn't rename the pipeline"),
    }),
    reorderPipelines: useMutation({
      mutationFn: (pipelineIds: string[]) =>
        reorderPipelinesApi(axios, storeId!, pipelineIds),
      onSuccess,
      onError: (err) => {
        toast.error(apiMessage(err, "Couldn't reorder the pipelines"));
        onSuccess();
      },
    }),
    archivePipeline: useMutation({
      mutationFn: (pipelineId: string) => archivePipelineApi(axios, pipelineId),
      onSuccess,
      onError: onError("Couldn't archive the pipeline"),
    }),
    applyTemplate: useMutation({
      mutationFn: (p: {
        pipelineId: string;
        templateKey: string;
        moves: { fromStageId: string; toStageName: string }[];
      }) =>
        applyTemplateApi(axios, p.pipelineId, {
          templateKey: p.templateKey,
          moves: p.moves,
        }),
      onSuccess,
      onError: onError("Couldn't change the template"),
    }),
    setWebsiteLeads: useMutation({
      mutationFn: (p: WebsiteLeads) =>
        setWebsiteLeadsApi(axios, { ...p, storeId: storeId! }),
      onSuccess,
      onError: onError("Couldn't save that"),
    }),
  };
}

/** One pipeline's stages: add, edit, reorder, remove and restore. */
export function useStageMutations(
  storeId: string | null,
  pipelineId: string | null,
) {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  // Every stage write returns the pipeline's stages in order: the cache
  // takes them at once, then the counts elsewhere refresh.
  const setStages = (stages: Stage[]) => {
    qc.setQueriesData<Pipeline>(
      { queryKey: keys.pipelinesOf(storeId) },
      (prev) =>
        prev?.isSetUp && prev.pipelineId === pipelineId
          ? { ...prev, stages }
          : prev,
    );
    refreshPipelines(qc, storeId);
  };
  const onError = (fallback: string) => (err: unknown) =>
    toast.error(apiMessage(err, fallback));

  return {
    createStage: useMutation({
      mutationFn: (
        p: StagePatch & {
          name: string;
          type: StageType;
          afterStageId?: string;
          beforeStageId?: string;
        },
      ) => createStageApi(axios, { ...p, pipelineId: pipelineId! }),
      onSuccess: setStages,
      onError: onError("Couldn't add the stage"),
    }),
    updateStage: useMutation({
      mutationFn: (p: { stageId: string; patch: StagePatch }) =>
        updateStageApi(axios, p.stageId, p.patch),
      onSuccess: setStages,
      onError: onError("Couldn't save the stage"),
    }),
    reorderStages: useMutation({
      mutationFn: (stageIds: string[]) =>
        reorderStagesApi(axios, pipelineId!, stageIds),
      onSuccess: setStages,
      onError: (err) => {
        toast.error(apiMessage(err, "Couldn't reorder the stages"));
        refreshPipelines(qc, storeId);
      },
    }),
    archiveStage: useMutation({
      mutationFn: (p: { stageId: string; moveDealsTo?: string }) =>
        archiveStageApi(axios, p.stageId, p.moveDealsTo),
      onSuccess: setStages,
      onError: onError("Couldn't remove the stage"),
    }),
    restoreStage: useMutation({
      mutationFn: (stageId: string) => restoreStageApi(axios, stageId),
      onSuccess: setStages,
      onError: onError("Couldn't restore the stage"),
    }),
  };
}

// ---------------- Deals ----------------

export function useCreateDeal() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateDealInput) => createDealApi(axios, payload),
    onSuccess: (deal) => {
      qc.setQueryData(keys.deal(deal.deal.id), deal);
      qc.invalidateQueries({ queryKey: keys.board });
    },
  });
}

export function useUpdateDeal(dealId: string) {
  const axios = useAxiosAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: UpdateDealInput) =>
      updateDealApi(axios, dealId, payload),
    onSuccess: (deal) => {
      qc.setQueryData(keys.deal(dealId), deal);
      qc.invalidateQueries({ queryKey: keys.activities(dealId) });
      qc.invalidateQueries({ queryKey: keys.board });
    },
    onError: (err) => {
      toast.error(apiMessage(err, "Couldn't save the deal"));
      if (isConflict(err))
        qc.invalidateQueries({ queryKey: keys.deal(dealId) });
    },
  });
}

type MoveVars = MoveDealInput & { dealId: string };

/**
 * Moves a card the moment it's dropped, then lets the server confirm.
 * A refused move puts every cached board back exactly as it was.
 */
export function useMoveDeal() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: (vars: MoveVars) =>
      moveDealApi(axios, vars.dealId, {
        stageId: vars.stageId,
        version: vars.version,
        nextFollowUpOn: vars.nextFollowUpOn,
        onHoldReason: vars.onHoldReason,
        lostReason: vars.lostReason,
        lostNote: vars.lostNote,
      }),
    onMutate: async (vars) => {
      await qc.cancelQueries({ queryKey: keys.board });
      const snapshots = qc.getQueriesData<Board>({ queryKey: keys.board });
      for (const [key, board] of snapshots) {
        if (board?.isSetUp) {
          qc.setQueryData(
            key,
            moveCard(board, vars.dealId, {
              stageId: vars.stageId,
              onHoldReason: vars.onHoldReason,
            }),
          );
        }
      }
      // The list shows the new stage at once; the refetch drops the row
      // if it no longer matches.
      patchListRows(qc, vars.dealId, (d) => ({
        ...d,
        stageId: vars.stageId,
        stageEnteredAt: new Date().toISOString(),
      }));
      return { snapshots };
    },
    onError: (err, _vars, ctx) => {
      ctx?.snapshots.forEach(([key, data]) => qc.setQueryData(key, data));
      toast.error(apiMessage(err, "Couldn't move the deal"));
    },
    onSettled: (_data, _err, vars) => refreshDeal(qc, vars.dealId),
  });
}

type ReadyBoard = Extract<Board, { isSetUp: true }>;

/**
 * Takes a card out of whichever column holds it and puts it at the top of
 * the one it's going to: a stage's (live, won or lost), or the archived
 * one when `to` is "archived".
 */
function moveCard(
  board: ReadyBoard,
  dealId: string,
  to:
    | { stageId: string; onHoldReason?: MoveDealInput["onHoldReason"] }
    | "archived",
): ReadyBoard {
  let moving: DealCard | undefined;
  const take = <C extends CardPile>(col: C): C => {
    const card = col.deals.find((d) => d.id === dealId);
    if (!card) return col;
    moving = card;
    return {
      ...col,
      deals: col.deals.filter((d) => d.id !== dealId),
      count: col.count - 1,
      totalMinor: col.totalMinor - card.valueMinor,
    };
  };
  let stages = board.stages.map(take);
  let closedStages = board.closedStages.map(take);
  let archived = board.archived ? take(board.archived) : board.archived;
  if (!moving) return { ...board, stages, closedStages, archived };

  const moved: DealCard =
    to === "archived"
      ? moving
      : {
          ...moving,
          stageId: to.stageId,
          stageEnteredAt: new Date().toISOString(),
          onHoldReason: to.onHoldReason ?? null,
        };
  const put = <C extends CardPile>(col: C): C => ({
    ...col,
    deals: [moved, ...col.deals],
    count: col.count + 1,
    totalMinor: col.totalMinor + moved.valueMinor,
  });
  if (to === "archived") {
    if (archived) archived = put(archived);
  } else {
    stages = stages.map((c) => (c.id === to.stageId ? put(c) : c));
    closedStages = closedStages.map((c) => (c.id === to.stageId ? put(c) : c));
  }
  return { ...board, stages, closedStages, archived };
}

/** Changes (or, given null, removes) one deal's row in every cached list. */
function patchListRows(
  qc: QueryClient,
  dealId: string,
  patch: (d: DealCard) => DealCard | null,
) {
  qc.setQueriesData<DealListPage>({ queryKey: keys.list }, (page) => {
    if (!page?.deals?.some((d) => d.id === dealId)) return page;
    const deals = page.deals
      .map((d) => (d.id === dealId ? patch(d) : d))
      .filter((d): d is DealCard => d !== null);
    return {
      ...page,
      deals,
      total: page.total - (page.deals.length - deals.length),
    };
  });
}

function refreshDeal(qc: QueryClient, dealId: string) {
  qc.invalidateQueries({ queryKey: keys.board });
  qc.invalidateQueries({ queryKey: keys.deal(dealId) });
  qc.invalidateQueries({ queryKey: keys.activities(dealId) });
}

export function useUndoMove() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (p: { dealId: string; moveId: string }) =>
      undoMoveApi(axios, p.dealId, p.moveId),
    onSettled: (_d, _e, vars) => refreshDeal(qc, vars.dealId),
    onError: (err) => toast.error(apiMessage(err, "Couldn't undo that")),
  });
}

export function useArchiveDeal() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (p: { dealId: string; version?: number }) =>
      archiveDealApi(axios, p.dealId, p.version),
    onMutate: async (vars) => {
      await qc.cancelQueries({ queryKey: keys.board });
      const snapshots = qc.getQueriesData<Board>({ queryKey: keys.board });
      for (const [key, board] of snapshots) {
        if (board?.isSetUp) {
          qc.setQueryData(key, moveCard(board, vars.dealId, "archived"));
        }
      }
      patchListRows(qc, vars.dealId, () => null);
      return { snapshots };
    },
    onError: (err, _v, ctx) => {
      ctx?.snapshots.forEach(([key, data]) => qc.setQueryData(key, data));
      toast.error(apiMessage(err, "Couldn't archive the deal"));
    },
    onSettled: (_d, _e, vars) => refreshDeal(qc, vars.dealId),
  });
}

export function useRestoreDeal() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (p: { dealId: string; nextFollowUpOn?: string | null }) =>
      restoreDealApi(axios, p.dealId, p.nextFollowUpOn),
    onSettled: (_d, _e, vars) => refreshDeal(qc, vars.dealId),
    onError: (err) => toast.error(apiMessage(err, "Couldn't restore the deal")),
  });
}

/** Puts off a deal's next follow-up, from the board or the list. */
export function useSnoozeDeal() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (p: { dealId: string; dueOn: string; version?: number }) =>
      snoozeDealApi(axios, p.dealId, p.dueOn, p.version),
    onSettled: (_d, _e, vars) => refreshDeal(qc, vars.dealId),
    onError: (err) => toast.error(apiMessage(err, "Couldn't snooze that")),
  });
}

/** One action over the deals ticked in the list. */
export function useBulkDeals() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: BulkDealsInput) => bulkDealsApi(axios, payload),
    onSettled: () => {
      qc.invalidateQueries({ queryKey: keys.board });
      qc.invalidateQueries({ queryKey: ["pipeline", "deal"] });
    },
    onError: (err) => toast.error(apiMessage(err, "Couldn't do that")),
  });
}

// ---------------- Products ----------------

export function useDealProducts(dealId: string) {
  const axios = useAxiosAuth();
  const qc = useQueryClient();
  return {
    replace: useMutation({
      mutationFn: (p: { version: number; items: DealProductInput[] }) =>
        replaceDealProductsApi(axios, dealId, p.version, p.items),
      onSuccess: () => refreshDeal(qc, dealId),
      onError: (err) => {
        toast.error(apiMessage(err, "Couldn't save the products"));
        if (isConflict(err)) refreshDeal(qc, dealId);
      },
    }),
    refreshPrices: useMutation({
      mutationFn: (version: number) =>
        refreshDealPricesApi(axios, dealId, version),
      onSuccess: (r) => {
        toast.success(
          r.changed
            ? `Updated ${r.changed} ${r.changed === 1 ? "price" : "prices"}`
            : "Prices are already up to date",
        );
        refreshDeal(qc, dealId);
      },
      onError: (err) => toast.error(apiMessage(err, "Couldn't refresh prices")),
    }),
  };
}

// ---------------- Timeline ----------------

export function useCreateActivity(dealId: string) {
  const axios = useAxiosAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: NewActivity) =>
      createActivityApi(axios, dealId, payload),
    onSuccess: () => refreshDeal(qc, dealId),
    onError: (err) => toast.error(apiMessage(err, "Couldn't save that")),
  });
}

export function useFollowUpActions(dealId: string) {
  const axios = useAxiosAuth();
  const qc = useQueryClient();
  return {
    complete: useMutation({
      mutationFn: ({
        activityId,
        ...done
      }: { activityId: string } & FollowUpDone) =>
        completeFollowUpApi(axios, dealId, activityId, done),
      onSuccess: () => refreshDeal(qc, dealId),
      onError: (err) => toast.error(apiMessage(err, "Couldn't tick that off")),
    }),
    snooze: useMutation({
      mutationFn: (p: { activityId: string; dueOn: string }) =>
        snoozeFollowUpApi(axios, dealId, p.activityId, p.dueOn),
      onSuccess: () => refreshDeal(qc, dealId),
      onError: (err) => toast.error(apiMessage(err, "Couldn't snooze that")),
    }),
  };
}

/**
 * Done and snooze from the Follow-ups list, where each row is a different
 * deal. The row leaves the list at once; the counts catch up on the
 * refetch.
 */
export function useFollowUpListActions() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  const dropRow = async (activityId: string, tabs: FollowUpPage["tab"][]) => {
    await qc.cancelQueries({ queryKey: keys.followUps });
    const snapshots = qc.getQueriesData<FollowUpPage>({
      queryKey: keys.followUps,
    });
    qc.setQueriesData<FollowUpPage>({ queryKey: keys.followUps }, (page) => {
      if (!page?.followUps || !tabs.includes(page.tab)) return page;
      const followUps = page.followUps.filter((f) => f.id !== activityId);
      if (followUps.length === page.followUps.length) return page;
      return { ...page, followUps, total: page.total - 1 };
    });
    return { snapshots };
  };
  const restore = (ctx?: { snapshots: [unknown, unknown][] }) => {
    for (const [key, data] of ctx?.snapshots ?? []) {
      qc.setQueryData(key as readonly unknown[], data);
    }
  };

  return {
    complete: useMutation({
      mutationFn: ({
        dealId,
        activityId,
        ...done
      }: { dealId: string; activityId: string } & FollowUpDone) =>
        completeFollowUpApi(axios, dealId, activityId, done),
      onMutate: (p) => dropRow(p.activityId, ["due", "upcoming"]),
      onError: (err, _p, ctx) => {
        restore(ctx);
        toast.error(apiMessage(err, "Couldn't tick that off"));
      },
      onSettled: (_d, _e, p) => refreshDeal(qc, p.dealId),
    }),
    snooze: useMutation({
      mutationFn: (p: { dealId: string; activityId: string; dueOn: string }) =>
        snoozeFollowUpApi(axios, p.dealId, p.activityId, p.dueOn),
      // A snooze is always to a later day, so it leaves Due; in Upcoming
      // it only moves.
      onMutate: (p) => dropRow(p.activityId, ["due"]),
      onError: (err, _p, ctx) => {
        restore(ctx);
        toast.error(apiMessage(err, "Couldn't snooze that"));
      },
      onSettled: (_d, _e, p) => refreshDeal(qc, p.dealId),
    }),
  };
}

/**
 * Adding people to a deal and taking them off. Either way the deal, its
 * timeline and the boards refresh: who can see it has changed.
 */
export function useDealPeople(dealId: string) {
  const axios = useAxiosAuth();
  const qc = useQueryClient();
  return {
    add: useMutation({
      mutationFn: (userId: string) => addCollaboratorApi(axios, dealId, userId),
      onSuccess: () => refreshDeal(qc, dealId),
      onError: (err) => toast.error(apiMessage(err, "Couldn't add them")),
    }),
    remove: useMutation({
      mutationFn: (userId: string) =>
        removeCollaboratorApi(axios, dealId, userId),
      onSuccess: () => refreshDeal(qc, dealId),
      onError: (err) =>
        toast.error(apiMessage(err, "Couldn't take them off the deal")),
    }),
  };
}

/** Starts a quote from the deal; the caller opens it. */
/** From a quote's page: the deals it could join, when asked. */
export function useQuoteDealOptions(quoteId: string, enabled: boolean) {
  const axios = useAxiosAuth();
  return useQuery({
    queryKey: ["pipeline", "quote-options", quoteId],
    enabled: useEnabled() && enabled,
    queryFn: () => fetchQuoteDealOptions(axios, quoteId),
  });
}

/**
 * Adds a quote to one of its customer's deals, or to a new deal opened
 * from it. Either way the quote page and the boards refresh.
 */
export function useAddQuoteToDeal(quoteId: string) {
  const axios = useAxiosAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (
      to:
        | { dealId: string }
        | { newDeal: { pipelineId?: string; ownerUserId?: string } },
    ) =>
      "dealId" in to
        ? attachDealQuoteApi(axios, to.dealId, quoteId).then((r) => ({
            dealId: to.dealId,
            movedTo: r.movedTo,
          }))
        : newDealFromQuoteApi(axios, quoteId, to.newDeal),
    onSuccess: ({ dealId }) => {
      qc.invalidateQueries({ queryKey: ["quotes"] });
      qc.invalidateQueries({
        queryKey: ["pipeline", "quote-options", quoteId],
      });
      refreshDeal(qc, dealId);
    },
    onError: (err) =>
      toast.error(apiMessage(err, "Couldn't add the quote to a deal")),
  });
}

/** The customer's quotes that could be added to the deal, when asked. */
export function useAttachableQuotes(dealId: string, enabled: boolean) {
  const axios = useAxiosAuth();
  return useQuery({
    queryKey: [...keys.deal(dealId), "attachable-quotes"],
    enabled: useEnabled() && enabled,
    queryFn: () => fetchAttachableQuotes(axios, dealId),
  });
}

export function useAttachDealQuote(dealId: string) {
  const axios = useAxiosAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (quoteId: string) => attachDealQuoteApi(axios, dealId, quoteId),
    onSuccess: () => refreshDeal(qc, dealId),
    onError: (err) => toast.error(apiMessage(err, "Couldn't add the quote")),
  });
}

export function useCreateDealQuote(dealId: string) {
  const axios = useAxiosAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: DealQuoteInput) =>
      createDealQuoteApi(axios, dealId, payload),
    onSuccess: () => refreshDeal(qc, dealId),
    onError: (err) => toast.error(apiMessage(err, "Couldn't start the quote")),
  });
}
