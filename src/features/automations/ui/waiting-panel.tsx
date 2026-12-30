"use client";

import { useState } from "react";
import { toast } from "sonner";
import { apiMessage } from "@/features/pipeline/hooks/use-pipeline";
import Loading from "@/shared/ui/loading";
import { Button } from "@/shared/ui/button";
import { SheetHeader, SheetTitle } from "@/shared/ui/sheet";
import { RULE_COPY, waitingShort } from "../config/automation-copy";
import {
  useAutomationMutations,
  useWaitingItems,
} from "../hooks/use-automations";
import type {
  AutomationsBoard,
  RuleKey,
  WaitingItem,
} from "../types/automations.type";
import { ItemView } from "./item-view";
import { WaitingList } from "./waiting-list";

export type Finished = { skipped: boolean; actionId: string | null };

export const keyOf = (i: WaitingItem) => `${i.id}:${i.step}`;

/**
 * Working through one automation's list: the list, then one at a time,
 * then on to the next automation with something waiting. What's been done
 * stays on the list, marked, until the sheet closes.
 */
export function WaitingPanel({
  storeId,
  rule,
  board,
  person,
  onNext,
  onClose,
}: {
  storeId: string;
  rule: RuleKey;
  board: AutomationsBoard;
  person: string | null;
  onNext: (rule: RuleKey) => void;
  onClose: () => void;
}) {
  const query = useWaitingItems(storeId, rule, person);
  const { undoSkip } = useAutomationMutations(storeId);
  const [finished, setFinished] = useState<Record<string, Finished>>({});
  const [openKey, setOpenKey] = useState<string | null>(null);

  if (query.isPending || query.isError) {
    return (
      <>
        <SheetHeader className="shrink-0 border-b px-4 pt-6 pb-4">
          <SheetTitle>{RULE_COPY[rule].name}</SheetTitle>
        </SheetHeader>
        {query.isPending ? (
          <Loading />
        ) : (
          <div className="flex flex-col items-start gap-3 p-4 text-sm">
            {apiMessage(query.error, "This list didn’t load.")}
            <Button variant="outline" onClick={() => query.refetch()}>
              Try again
            </Button>
          </div>
        )}
      </>
    );
  }

  const items = query.data;
  const left = items.filter((i) => !finished[keyOf(i)]);

  // The next automation with something waiting, after this one or from
  // the top.
  const at = board.rules.findIndex((r) => r.key === rule);
  const following = [
    ...board.rules.slice(at + 1),
    ...board.rules.slice(0, at),
  ].find((r) => r.mode !== "off" && r.waiting > 0);
  const next = following
    ? {
        label: `Next: ${waitingShort(following.key, following.waiting)}`,
        go: () => onNext(following.key),
      }
    : null;

  const finish = (done: { key: string; result: Finished }[]) =>
    setFinished((was) => ({
      ...was,
      ...Object.fromEntries(done.map((d) => [d.key, d.result])),
    }));

  const undo = (item: WaitingItem) => {
    const key = keyOf(item);
    const id = finished[key]?.actionId;
    if (!id) return;
    undoSkip.mutate([id], {
      onSuccess: () =>
        setFinished((was) => {
          const rest = { ...was };
          delete rest[key];
          return rest;
        }),
      onError: (err) =>
        toast.error(apiMessage(err, "That didn’t undo. Try again.")),
    });
  };

  // One thing to do needs no list; low stock is always one order.
  const alone = items.length === 1 && rule !== "orders" ? items[0] : null;
  const picked = openKey
    ? items.find((i) => keyOf(i) === openKey)
    : alone && !finished[keyOf(alone)]
      ? alone
      : undefined;

  if (picked) {
    return (
      <ItemView
        key={keyOf(picked)}
        storeId={storeId}
        rule={rule}
        item={picked}
        place={{ at: items.length - left.length + 1, of: items.length }}
        onBack={alone ? undefined : () => setOpenKey(null)}
        onFinished={(result) => {
          const key = keyOf(picked);
          finish([{ key, result }]);
          // On down the list, then back round to any passed over.
          const rest = left.filter((i) => keyOf(i) !== key);
          const from = items.indexOf(picked);
          const then = rest.find((i) => items.indexOf(i) > from) ?? rest[0];
          setOpenKey(then ? keyOf(then) : null);
        }}
      />
    );
  }

  return (
    <WaitingList
      storeId={storeId}
      rule={rule}
      board={board}
      person={person}
      items={items}
      finished={finished}
      onFinish={finish}
      onOpen={(item) => setOpenKey(keyOf(item))}
      onUndo={undo}
      next={next}
      onClose={onClose}
    />
  );
}
