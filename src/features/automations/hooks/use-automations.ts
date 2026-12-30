"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSession } from "next-auth/react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import {
  actOnItems,
  fetchAutomations,
  fetchAutomationsHistory,
  fetchAutomationsWaiting,
  fetchOpenedItem,
  fetchWaitingItems,
  previewSettingApi,
  saveCustomerPhoneApi,
  saveSettingApi,
  shareOutApi,
  undoShareOutApi,
  undoSkipApi,
} from "../api/automations.api";
import type {
  ActInput,
  AutomationsBoard,
  Channel,
  Moved,
  RuleConfig,
  RuleKey,
  RuleMode,
} from "../types/automations.type";

const keys = {
  all: ["automations"] as const,
  boards: ["automations", "board"] as const,
  board: (storeId: string | null, person: string | null) =>
    ["automations", "board", storeId, person] as const,
  waiting: (storeId: string | null) =>
    ["automations", "waiting", storeId] as const,
  history: (storeId: string) => ["automations", "history", storeId] as const,
  items: ["automations", "items"] as const,
  itemsOf: (storeId: string, rule: RuleKey, person: string | null) =>
    ["automations", "items", storeId, rule, person] as const,
  opened: (storeId: string, rule: RuleKey, id: string, via: Channel | null) =>
    ["automations", "opened", storeId, rule, id, via] as const,
};

function useEnabled() {
  const { data: session } = useSession();
  return !!session?.backendTokens?.accessToken;
}

export function useAutomations(storeId: string | null, person: string | null) {
  const axios = useAxiosAuth();
  return useQuery({
    queryKey: keys.board(storeId, person),
    enabled: useEnabled() && !!storeId,
    queryFn: () => fetchAutomations(axios, storeId!, person),
    // Picking a person keeps the board up while theirs loads.
    placeholderData: (previous, query) =>
      query?.queryKey[2] === storeId ? previous : undefined,
    refetchInterval: 60_000,
    refetchIntervalInBackground: false,
  });
}

/** How many are waiting for this person, for the sidebar. */
export function useAutomationsWaiting(
  storeId: string | null,
  enabled: boolean,
) {
  const axios = useAxiosAuth();
  return useQuery({
    queryKey: keys.waiting(storeId),
    enabled: useEnabled() && enabled && !!storeId,
    queryFn: () => fetchAutomationsWaiting(axios, storeId!),
    staleTime: 60_000,
  });
}

export function useAutomationsHistory(storeId: string) {
  const axios = useAxiosAuth();
  return useQuery({
    queryKey: keys.history(storeId),
    enabled: useEnabled(),
    queryFn: () => fetchAutomationsHistory(axios, storeId),
  });
}

/**
 * What's waiting on one automation. Read once each time the sheet opens
 * and then left alone: people go off to WhatsApp and come back, and the
 * list has to be as they left it, with what they've done marked on it.
 */
export function useWaitingItems(
  storeId: string,
  rule: RuleKey,
  person: string | null,
) {
  const axios = useAxiosAuth();
  return useQuery({
    queryKey: keys.itemsOf(storeId, rule, person),
    enabled: useEnabled(),
    queryFn: () => fetchWaitingItems(axios, storeId, rule, person),
    staleTime: Infinity,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
}

export function useOpenedItem(
  storeId: string,
  rule: RuleKey,
  id: string,
  via: Channel | null,
) {
  const axios = useAxiosAuth();
  return useQuery({
    queryKey: keys.opened(storeId, rule, id, via),
    enabled: useEnabled(),
    queryFn: () => fetchOpenedItem(axios, storeId, rule, id, via),
    // The message is theirs once it's on screen: never rewritten under them.
    staleTime: Infinity,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    retry: false,
  });
}

export function useAutomationMutations(storeId: string) {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  /** The board and the sidebar's count, but not an open list. */
  const refreshCounts = () => {
    void qc.invalidateQueries({ queryKey: keys.boards });
    void qc.invalidateQueries({ queryKey: keys.waiting(storeId) });
    void qc.invalidateQueries({ queryKey: keys.history(storeId) });
  };

  const act = useMutation({
    mutationFn: ({
      rule,
      ...input
    }: Omit<ActInput, "storeId"> & {
      rule: RuleKey;
    }) => actOnItems(axios, rule, { storeId, ...input }),
    onSettled: () => {
      refreshCounts();
      // Deals, orders and customers' timelines show what was just done.
      void qc.invalidateQueries({ queryKey: ["pipeline"] });
    },
  });

  const undoSkip = useMutation({
    mutationFn: (ids: string[]) => undoSkipApi(axios, storeId, ids),
    onSettled: refreshCounts,
  });

  const refreshItems = () => qc.invalidateQueries({ queryKey: keys.items });

  const shareOut = useMutation({
    mutationFn: ({ rule, people }: { rule: RuleKey; people: string[] }) =>
      shareOutApi(axios, rule, storeId, people),
    onSuccess: () => refreshItems(),
    onSettled: refreshCounts,
  });

  const undoShareOut = useMutation({
    mutationFn: (moved: Moved[]) => undoShareOutApi(axios, storeId, moved),
    onSuccess: () => refreshItems(),
    onSettled: refreshCounts,
  });

  const save = useMutation({
    mutationFn: ({
      rule,
      ...change
    }: {
      rule: RuleKey;
      mode?: RuleMode;
      config?: RuleConfig;
    }) => saveSettingApi(axios, rule, { storeId, ...change }),
    onSuccess: (saved, { rule }) => {
      // The switch moves at once; what's waiting follows with the refetch.
      qc.setQueriesData<AutomationsBoard>({ queryKey: keys.boards }, (board) =>
        board
          ? {
              ...board,
              rules: board.rules.map((r) =>
                r.key === rule
                  ? { ...r, mode: saved.mode, config: saved.config }
                  : r,
              ),
            }
          : board,
      );
    },
    onSettled: refreshCounts,
  });

  const savePhone = useMutation({
    mutationFn: ({
      customerId,
      phone,
    }: {
      customerId: string;
      phone: string;
    }) => saveCustomerPhoneApi(axios, customerId, phone),
  });

  /** Next time a list opens, it's read afresh. */
  const forgetLists = () => {
    qc.removeQueries({ queryKey: keys.items });
    qc.removeQueries({ queryKey: ["automations", "opened"] });
  };

  return {
    act,
    undoSkip,
    shareOut,
    undoShareOut,
    save,
    savePhone,
    forgetLists,
  };
}

/** How many emails a change would send, before it's saved. */
export function useSettingPreview(
  storeId: string,
  rule: RuleKey,
  change: { mode: RuleMode; config: RuleConfig },
  enabled: boolean,
) {
  const axios = useAxiosAuth();
  return useQuery({
    queryKey: ["automations", "preview", storeId, rule, change],
    enabled: useEnabled() && enabled,
    queryFn: () => previewSettingApi(axios, rule, { storeId, ...change }),
    placeholderData: (previous) => previous,
  });
}
