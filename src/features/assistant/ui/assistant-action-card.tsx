"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { AlertTriangle, Check, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/shared/ui/button";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import type { AssistantActionCard } from "../types/types";

// Rows shown before "Show all".
const ROWS_SHOWN = 6;

// What a change touches, refreshed once it's made or undone so the page
// behind the panel shows the new figures.
const TOUCHED_QUERIES = [
  "products",
  "product",
  "product-full",
  "product-variants",
  "product-options",
  "product-images",
  "categories",
  "category",
  "inventory",
  "orders",
  "order",
  "quotes",
  "customers",
  "admin",
  "billing",
];

// A row whose values don't fit on one line beside its label (copy,
// category lists) reads as text instead.
const isLong = (row: { before: string; after: string }) =>
  row.before.length + row.after.length > 44;
// "—": the field had nothing before (a new product or variant).
const isNew = (before: string) => before === "—" || before === "New";

type Verb = "confirm" | "cancel" | "undo";

// Product copy is saved as HTML (the product page's editor); the card
// shows its words.
const plain = (html: string) =>
  html
    .replace(/<\/(p|li|h[1-6])>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/\n{2,}/g, "\n")
    .trim();

/**
 * A change the AI Assistant prepared (phase 2 of workspace/docs/
 * assistant-actions/plan.md): each row before → after, any warnings, then
 * Confirm and Cancel. Nothing changes until Confirm; once done, Undo stays
 * for five minutes.
 *
 * Its state is the server's: the reply only says how it started. A card
 * drawn again (the panel reopened, another page, a reloaded chat) asks for
 * its status, and Confirm, Cancel and Undo update every copy, so a confirmed
 * card never offers Confirm again.
 */
export function AssistantActionCardView({
  card: initial,
  compact = false,
}: {
  card: AssistantActionCard;
  compact?: boolean;
}) {
  const axios = useAxiosAuth();
  const queryClient = useQueryClient();
  const cardKey = ["assistant-action", initial.id] as const;
  const { data: card = initial } = useQuery({
    queryKey: cardKey,
    queryFn: async () => {
      const res = await axios.get(`/api/admin/assistant/actions/${initial.id}`);
      return (res.data?.data ?? res.data) as AssistantActionCard;
    },
    // What the reply carried until the server answers; always asked again.
    initialData: initial,
    initialDataUpdatedAt: 0,
    refetchOnWindowFocus: false,
  });
  const [showAll, setShowAll] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const now = useNow(card);

  const act = useMutation({
    mutationFn: async (verb: Verb) => {
      const res = await axios.post(
        `/api/admin/assistant/actions/${card.id}/${verb}`,
      );
      return (res.data?.data ?? res.data) as AssistantActionCard;
    },
    onMutate: () => setProblem(null),
    onSuccess: (next, verb) => {
      queryClient.setQueryData(cardKey, next);
      if (verb !== "cancel") {
        for (const key of TOUCHED_QUERIES) {
          void queryClient.invalidateQueries({ queryKey: [key] });
        }
      }
    },
    onError: (err) => {
      setProblem(
        (isAxiosError(err) && err.response?.data?.message) ||
          "That didn't go through. Try again.",
      );
    },
  });

  const expired =
    card.status === "expired" ||
    (card.status === "pending" && Date.parse(card.expiresAt) <= now);
  const status = expired ? "expired" : card.status;
  const canUndo =
    status === "confirmed" &&
    !!card.undoUntil &&
    Date.parse(card.undoUntil) > now;
  const busy = act.isPending || status === "running" || status === "undoing";
  const longText = card.kind === "product_copy";
  const rows = showAll
    ? card.preview.rows
    : card.preview.rows.slice(0, ROWS_SHOWN);
  const hidden = card.preview.rows.length - rows.length;

  return (
    <section
      aria-label={card.title}
      className={cn(
        "mt-3 overflow-hidden rounded-xl border border-border bg-card",
        compact ? "text-[13px]" : "text-sm",
      )}
    >
      <div className="flex items-start justify-between gap-3 px-3.5 pb-2 pt-3">
        <div className="min-w-0">
          <p className="font-semibold text-foreground">{card.title}</p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {card.preview.summary}
          </p>
        </div>
        <StatusLabel status={status} />
      </div>

      <ul className="border-t border-border">
        {rows.map((row, i) => {
          const long = longText || isLong(row);
          return (
            <li
              key={`${row.label}-${i}`}
              className={cn(
                "px-3.5 py-2",
                i > 0 && "border-t border-border/60",
                long
                  ? "space-y-1"
                  : "flex items-baseline justify-between gap-3",
              )}
            >
              <RowLabel row={row} longText={long} />
              {long ? (
                <>
                  <p className="line-clamp-4 whitespace-pre-wrap text-foreground">
                    {plain(row.after)}
                  </p>
                  {row.before && !isNew(row.before) && (
                    <p className="line-clamp-2 text-xs text-muted-foreground">
                      Now: {plain(row.before)}
                    </p>
                  )}
                </>
              ) : isNew(row.before) ? (
                <span className="shrink-0 font-medium tabular-nums text-foreground">
                  {row.after}
                </span>
              ) : (
                <span className="shrink-0 tabular-nums text-muted-foreground">
                  {row.before}
                  <span aria-hidden> → </span>
                  <span className="sr-only"> to </span>
                  <span className="font-medium text-foreground">
                    {row.after}
                  </span>
                </span>
              )}
            </li>
          );
        })}
        {hidden > 0 && (
          <li className="border-t border-border/60 px-3.5 py-2">
            <button
              type="button"
              onClick={() => setShowAll(true)}
              className="text-xs font-medium text-primary hover:underline"
            >
              Show all {card.preview.rows.length}
            </button>
          </li>
        )}
      </ul>

      {card.preview.warnings.length > 0 && status === "pending" && (
        <ul className="space-y-1 border-t border-border px-3.5 py-2">
          {card.preview.warnings.map((w) => (
            <li
              key={w}
              className="flex gap-1.5 text-xs text-amber-700 dark:text-amber-400"
            >
              <AlertTriangle className="mt-px size-3.5 shrink-0" />
              {w}
            </li>
          ))}
        </ul>
      )}

      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-border px-3.5 py-2.5">
        {status === "pending" || status === "running" ? (
          <>
            <Button
              size="sm"
              onClick={() => act.mutate("confirm")}
              disabled={busy}
            >
              {busy && <Loader2 className="size-3.5 animate-spin" />}
              Confirm
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => act.mutate("cancel")}
              disabled={busy}
            >
              Cancel
            </Button>
            <span className="text-xs text-muted-foreground">
              Nothing changes until you confirm.
            </span>
          </>
        ) : (
          <>
            <span className="text-xs text-muted-foreground">
              {status === "confirmed"
                ? canUndo
                  ? "Changed. You can undo it for 5 minutes."
                  : "Changed."
                : OUTCOME[status]}
            </span>
            {(canUndo || status === "undoing") && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => act.mutate("undo")}
                disabled={busy}
                className="ml-auto"
              >
                {busy && <Loader2 className="size-3.5 animate-spin" />}
                Undo
              </Button>
            )}
          </>
        )}
      </div>

      {(problem || card.error) && (
        <p
          className={cn(
            "border-t border-border px-3.5 py-2 text-xs",
            status === "failed" || problem
              ? "text-destructive"
              : "text-muted-foreground",
          )}
        >
          {problem ?? card.error}
        </p>
      )}
    </section>
  );
}

const OUTCOME: Record<string, string> = {
  undoing: "Undoing…",
  cancelled: "Cancelled. Nothing changed.",
  expired: "Expired. Nothing changed; ask again for a fresh card.",
  failed: "Not done. Nothing changed.",
  undone: "Undone. Put back as it was.",
};

function StatusLabel({ status }: { status: string }) {
  if (status === "confirmed") {
    return (
      <span className="flex shrink-0 items-center gap-1 text-xs font-medium text-green-600 dark:text-green-400">
        <Check className="size-3.5" />
        Done
      </span>
    );
  }
  const label: Record<string, string> = {
    pending: "Needs your OK",
    running: "Saving…",
    undoing: "Undoing…",
    cancelled: "Cancelled",
    expired: "Expired",
    failed: "Not done",
    undone: "Undone",
  };
  return (
    <span
      className={cn(
        "shrink-0 text-xs font-medium",
        status === "failed" ? "text-destructive" : "text-muted-foreground",
      )}
    >
      {label[status] ?? status}
    </span>
  );
}

function RowLabel({
  row,
  longText,
}: {
  row: AssistantActionCard["preview"]["rows"][number];
  longText: boolean;
}) {
  const className = cn(
    "min-w-0 truncate",
    longText
      ? "block text-xs font-medium text-muted-foreground"
      : "text-foreground",
  );
  return row.href && !longText ? (
    <Link href={row.href} className={cn(className, "hover:underline")}>
      {row.label}
    </Link>
  ) : (
    <span className={className}>{row.label}</span>
  );
}

// Re-renders when a pending card expires or Undo's five minutes run out,
// so the buttons go without a reload.
function useNow(card: AssistantActionCard) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const next = [card.expiresAt, card.undoUntil]
      .filter((t): t is string => !!t)
      .map((t) => Date.parse(t) - Date.now())
      .filter((ms) => ms > 0);
    if (!next.length) return;
    const timer = setTimeout(() => setNow(Date.now()), Math.min(...next) + 50);
    return () => clearTimeout(timer);
  }, [card.expiresAt, card.undoUntil, now]);
  return now;
}
