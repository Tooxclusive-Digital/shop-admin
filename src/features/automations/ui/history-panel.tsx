"use client";

import { EmptyState } from "@/shared/ui/empty-state";
import Loading from "@/shared/ui/loading";
import { SheetHeader, SheetTitle } from "@/shared/ui/sheet";
import { useAutomationsHistory } from "../hooks/use-automations";
import type { LogEntry } from "../types/automations.type";
import { dayName, timeOf } from "../utils/dates";
import { Lightning } from "./lightning";

/** What the automations did, a day at a time, with what people did for them. */
export function HistoryPanel({ storeId }: { storeId: string }) {
  const history = useAutomationsHistory(storeId);
  const days: { day: string; rows: LogEntry[] }[] = [];
  for (const e of history.data ?? []) {
    const last = days[days.length - 1];
    if (last?.day === e.day) last.rows.push(e);
    else days.push({ day: e.day, rows: [e] });
  }

  return (
    <>
      <SheetHeader className="shrink-0 border-b px-4 pt-6 pb-4">
        <SheetTitle>What it did</SheetTitle>
      </SheetHeader>
      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-5">
        {history.isPending ? (
          <Loading />
        ) : days.length === 0 ? (
          <EmptyState
            icon={<Lightning />}
            title={history.isError ? "This didn’t load" : "Nothing yet"}
            description={
              history.isError
                ? "Check your connection and open it again."
                : "What your automations do shows here, day by day, for two weeks."
            }
          />
        ) : (
          days.map((d) => (
            <section key={d.day} className="pb-5">
              <h3 className="mb-2.5 text-sm font-semibold">{dayName(d.day)}</h3>
              <ol>
                {d.rows.map((r) => (
                  <li
                    key={`${r.rule}:${r.event}:${r.byItself}`}
                    className="relative pb-4 pl-6 last:pb-0"
                  >
                    <span
                      aria-hidden
                      className="absolute top-1.5 left-0 size-[9px] rounded-full bg-primary"
                    />
                    <span
                      aria-hidden
                      className="absolute top-4 -bottom-1 left-[3.75px] w-[1.5px] bg-border in-[li:last-child]:hidden"
                    />
                    <span className="block text-[15px]">{r.text}</span>
                    <span className="text-sm text-muted-foreground">
                      {timeOf(r.at)}
                    </span>
                  </li>
                ))}
              </ol>
            </section>
          ))
        )}
      </div>
    </>
  );
}
