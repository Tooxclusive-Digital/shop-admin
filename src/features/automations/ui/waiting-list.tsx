"use client";

import { useState } from "react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { apiMessage } from "@/features/pipeline/hooks/use-pipeline";
import { initials } from "@/features/pipeline/ui/deal-card";
import { Button } from "@/shared/ui/button";
import { Checkbox } from "@/shared/ui/checkbox";
import {
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/shared/ui/sheet";
import { useDone } from "@/shared/hooks/use-done";
import { useFormatMoney } from "@/shared/utils/format-money";
import { personTone } from "@/shared/utils/person-tone";
import { listed, waitingLine } from "../config/automation-copy";
import { finishedWord, itemMeta } from "../config/item-copy";
import { useAutomationMutations } from "../hooks/use-automations";
import type {
  AutomationsBoard,
  Moved,
  RuleKey,
  WaitingItem,
} from "../types/automations.type";
import { keyOf, type Finished } from "./waiting-panel";

/** Fewer than this isn't worth sharing out. */
const SHARE_FROM = 6;

/**
 * Everything waiting on one automation, biggest first. Messages are read
 * and sent one at a time; emails can also all go together, and orders are
 * ticked off in one go.
 */
export function WaitingList({
  storeId,
  rule,
  board,
  person,
  items,
  finished,
  onFinish,
  onOpen,
  onUndo,
  next,
  onClose,
}: {
  storeId: string;
  rule: RuleKey;
  board: AutomationsBoard;
  person: string | null;
  items: WaitingItem[];
  finished: Record<string, Finished>;
  onFinish: (done: { key: string; result: Finished }[]) => void;
  onOpen: (item: WaitingItem) => void;
  onUndo: (item: WaitingItem) => void;
  next: { label: string; go: () => void } | null;
  onClose: () => void;
}) {
  const { act } = useAutomationMutations(storeId);
  const { fromMinor } = useFormatMoney();
  const { isDone, show } = useDone();
  const [unticked, setUnticked] = useState<Set<string>>(new Set());
  const [problems, setProblems] = useState<Record<string, string>>({});
  const [missed, setMissed] = useState<{ n: number; of: number } | null>(null);

  const ticks = rule === "orders";
  const left = items.filter((i) => !finished[keyOf(i)]);
  const ticked = left.filter((i) => !unticked.has(keyOf(i)));
  const byEmail = ticks ? [] : left.filter((i) => i.channel === "email");
  const together = ticks ? ticked : byEmail;
  const already = board.rules.find((r) => r.key === rule)?.doneToday ?? 0;

  const doTogether = () =>
    act.mutate(
      {
        rule,
        action: ticks ? "mark_sent" : "email",
        items: together.map((i) => ({ id: i.id, step: i.step })),
      },
      {
        onSuccess: ({ done, failed }) => {
          setMissed(null);
          setProblems(Object.fromEntries(failed.map((f) => [f.id, f.message])));
          const went = new Map(done.map((d) => [d.id, d.actionId]));
          const results = together
            .filter((i) => went.has(i.id))
            .map((i) => ({
              key: keyOf(i),
              result: { skipped: false, actionId: went.get(i.id) ?? null },
            }));
          if (failed.length) {
            // The rows say why, and pressing again leaves them out.
            const keys = new Set(failed.map((f) => f.id));
            setUnticked(
              (was) =>
                new Set([
                  ...was,
                  ...together.filter((i) => keys.has(i.id)).map(keyOf),
                ]),
            );
            setMissed({ n: failed.length, of: together.length });
            onFinish(results);
          } else {
            // "Sent" on the button first, then the rows.
            show(() => onFinish(results));
          }
        },
        onError: (err) =>
          toast.error(apiMessage(err, "That didn’t go. Try again.")),
      },
    );

  const n = together.length;
  const allEmails = !ticks && n > 1 && n === left.length;
  return (
    <>
      <SheetHeader className="shrink-0 border-b px-4 pt-6 pb-4">
        <SheetTitle className="text-[17px]">
          {left.length ? waitingLine(rule, left.length) : "All done"}
        </SheetTitle>
        {left.length > 0 && (ticks || rule === "quiet" || already > 0) && (
          <SheetDescription>
            {ticks
              ? "Untick any that haven’t gone out"
              : rule === "quiet"
                ? "Close them, or keep them open"
                : `${already} ${already === 1 ? "other was" : "others were"} emailed today`}
          </SheetDescription>
        )}
      </SheetHeader>

      <div className="min-h-0 flex-1 overflow-y-auto">
        {!person && (
          <ShareStrip
            storeId={storeId}
            rule={rule}
            board={board}
            items={left}
          />
        )}
        {missed && (
          <p
            role="alert"
            className="border-b bg-destructive/[0.07] px-4 py-3 text-sm"
          >
            {missed.n} of {missed.of} didn’t go through. Each one says why.
          </p>
        )}
        <ul>
          {items.map((item) => {
            const key = keyOf(item);
            const over = finished[key];
            const problem = problems[item.id];
            const words = (
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[15px] font-semibold">
                  {item.name}
                </span>
                <span
                  className={cn(
                    "block text-sm",
                    problem && !over
                      ? "text-destructive"
                      : "truncate text-muted-foreground",
                  )}
                >
                  {problem && !over ? problem : itemMeta(rule, item)}
                </span>
              </span>
            );
            const amount = item.amountMinor ? (
              <span className="text-[15px] font-semibold tabular-nums">
                {fromMinor(item.amountMinor, item.currency)}
              </span>
            ) : null;
            const row =
              "flex min-h-[62px] w-full items-center gap-3 border-b px-4 py-2.5 text-left";

            if (over) {
              return (
                <li key={key} className={cn(row, "text-muted-foreground")}>
                  {words}
                  <span
                    className={cn(
                      "text-sm font-medium",
                      !over.skipped && "text-emerald-700 dark:text-emerald-400",
                    )}
                  >
                    {finishedWord(rule, over.skipped)}
                  </span>
                  {over.skipped && over.actionId && (
                    <Button
                      variant="link"
                      size="sm"
                      className="px-0"
                      onClick={() => onUndo(item)}
                    >
                      Undo
                    </Button>
                  )}
                </li>
              );
            }
            if (ticks) {
              return (
                <li key={key}>
                  <label className={cn(row, "cursor-pointer hover:bg-muted")}>
                    <Checkbox
                      checked={!unticked.has(key)}
                      disabled={act.isPending}
                      onCheckedChange={(on) =>
                        setUnticked((was) => {
                          const now = new Set(was);
                          if (on === true) now.delete(key);
                          else now.add(key);
                          return now;
                        })
                      }
                    />
                    {words}
                    {amount}
                  </label>
                </li>
              );
            }
            return (
              <li key={key}>
                <button
                  type="button"
                  onClick={() => onOpen(item)}
                  className={cn(row, "cursor-pointer hover:bg-muted")}
                >
                  {words}
                  {amount}
                  {board.seesEveryone && !person && item.owner && (
                    <span
                      title={item.owner.name}
                      className={cn(
                        "inline-flex size-[26px] shrink-0 items-center justify-center rounded-full text-[11px] font-semibold",
                        personTone(item.owner.name),
                      )}
                    >
                      <span className="sr-only">{item.owner.name}</span>
                      <span aria-hidden>{initials(item.owner.name)}</span>
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
        {ticks && left.length > 0 && (
          <p className="px-4 py-3.5 text-sm text-amber-700 dark:text-amber-400">
            This takes the items out of stock and can’t be undone here.
          </p>
        )}
        {n > 1 && !ticks && (
          <p className="px-4 py-3.5 text-sm text-muted-foreground">
            Sending them together uses your usual wording with each customer’s
            own details, and {n * board.emailCredits} email credits.
          </p>
        )}
      </div>

      <SheetFooter className="mt-0 shrink-0 flex-row justify-end gap-2 border-t px-4 py-4">
        {left.length === 0 ? (
          next ? (
            <>
              <Button variant="clean" onClick={onClose}>
                Close
              </Button>
              <Button onClick={next.go}>{next.label}</Button>
            </>
          ) : (
            <Button onClick={onClose}>Close</Button>
          )
        ) : (
          <>
            {!ticks && (
              <Button
                // When every one is an email, sending them all together is
                // the quick way through; otherwise most need reading.
                variant={allEmails ? "clean" : "default"}
                className={cn(!allEmails && "order-last")}
                onClick={() => onOpen(left[0])}
              >
                {allEmails
                  ? "One at a time"
                  : left.length < items.length
                    ? `Carry on, ${left.length} left`
                    : left.length > 1 && items.some((i) => i.amountMinor)
                      ? "Start with the biggest"
                      : "Start"}
              </Button>
            )}
            {(ticks || n > 1) && (
              <Button
                variant={ticks || allEmails ? "default" : "clean"}
                onClick={doTogether}
                disabled={n === 0}
                isLoading={act.isPending}
                isDone={isDone}
                busyLabel={ticks ? "Marking" : "Sending"}
                doneLabel={ticks ? "Marked" : "Sent"}
              >
                {ticks
                  ? n > 0
                    ? `Mark ${n} as sent`
                    : "Mark as sent"
                  : allEmails
                    ? `Send all ${n} emails`
                    : `Send the ${n} emails`}
              </Button>
            )}
          </>
        )}
      </SheetFooter>
    </>
  );
}

/** When most of a long list is one person's: share it between everyone. */
function ShareStrip({
  storeId,
  rule,
  board,
  items,
}: {
  storeId: string;
  rule: RuleKey;
  board: AutomationsBoard;
  items: WaitingItem[];
}) {
  const { shareOut, undoShareOut } = useAutomationMutations(storeId);
  const [moved, setMoved] = useState<Moved[] | null>(null);
  const people = board.team.filter((p) => p.selling);

  const loads = new Map<string, { name: string; n: number }>();
  for (const { owner } of items) {
    if (!owner) continue;
    const was = loads.get(owner.id);
    loads.set(owner.id, { name: owner.name, n: (was?.n ?? 0) + 1 });
  }
  const most = [...loads.values()].sort((a, b) => b.n - a.n)[0];
  const lopsided =
    board.canManage &&
    board.crm &&
    people.length > 1 &&
    items.length >= SHARE_FROM &&
    !!most &&
    most.n > items.length / 2;
  if (!moved && !lopsided) return null;

  const first = (name: string) => name.split(" ")[0];
  const fail = (err: unknown) =>
    toast.error(apiMessage(err, "That didn’t work. Try again."));

  return (
    <div className="flex min-h-11 items-center justify-between gap-3 border-b bg-primary/[0.07] px-4 py-1.5 text-sm">
      <span>
        {moved
          ? `Shared between ${listed(
              people.map((p) => first(p.name)),
              "and",
            )}`
          : `${first(most!.name)} has ${most!.n} of these`}
      </span>
      {moved ? (
        <Button
          variant="link"
          className="px-0"
          disabled={undoShareOut.isPending}
          onClick={() =>
            undoShareOut.mutate(moved, {
              onSuccess: () => setMoved(null),
              onError: fail,
            })
          }
        >
          {undoShareOut.isPending ? "Putting them back" : "Undo"}
        </Button>
      ) : (
        <Button
          variant="link"
          className="px-0"
          disabled={shareOut.isPending}
          onClick={() =>
            shareOut.mutate(
              { rule, people: people.map((p) => p.id) },
              {
                onSuccess: (r) => {
                  setMoved(r.moved);
                  if (r.failed.length) toast.error(r.failed[0].message);
                },
                onError: fail,
              },
            )
          }
        >
          {shareOut.isPending ? "Sharing" : "Share them out"}
        </Button>
      )}
    </div>
  );
}
