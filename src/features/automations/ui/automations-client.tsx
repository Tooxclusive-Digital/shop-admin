"use client";

import { useState } from "react";
import { isAxiosError } from "axios";
import { Pause, Play } from "lucide-react";
import { toast } from "sonner";
import { Lightning } from "./lightning";
import { Button } from "@/shared/ui/button";
import { EmptyState } from "@/shared/ui/empty-state";
import Loading from "@/shared/ui/loading";
import PageHeader from "@/shared/ui/page-header";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { Sheet, SheetContent } from "@/shared/ui/sheet";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { apiMessage } from "@/features/pipeline/hooks/use-pipeline";
import {
  useAutomationMutations,
  useAutomations,
} from "../hooks/use-automations";
import { useReducedMotion } from "../hooks/use-reduced-motion";
import { DEAL_RULES } from "../config/automation-copy";
import type { Automation, RuleKey } from "../types/automations.type";
import { AutomationsBoardView } from "./automations-board";
import { HistoryPanel } from "./history-panel";
import { RulePanel } from "./rule-panel";
import { WaitingPanel } from "./waiting-panel";

const EVERYONE = "everyone";

type View =
  | { kind: "waiting"; rule: RuleKey }
  | { kind: "rule"; rule: RuleKey }
  | { kind: "history" };

/**
 * What SalesCenta does by itself, on one board: a card for each
 * automation, with what it last did or what it needs someone for.
 * Working through what's waiting, and switching one off or changing how
 * it runs, happen in a sheet over the board.
 */
export function AutomationsClient() {
  const { activeStoreId } = useStoreScope();
  if (!activeStoreId) return <Loading />;
  // A new store starts its own board, sheets shut.
  return <StoreAutomations key={activeStoreId} storeId={activeStoreId} />;
}

function StoreAutomations({ storeId }: { storeId: string }) {
  const [person, setPerson] = useState<string | null>(null);
  const board = useAutomations(storeId, person);
  const { save, forgetLists } = useAutomationMutations(storeId);
  const calm = useReducedMotion();
  const [paused, setPaused] = useState(false);

  // The view stays put while the sheet slides away, so it isn't blank.
  const [view, setView] = useState<View | null>(null);
  const [open, setOpen] = useState(false);
  const show = (next: View) => {
    // A list is read afresh each time the sheet opens on it.
    if (!open) forgetLists();
    setView(next);
    setOpen(true);
  };
  const close = () => setOpen(false);

  if (board.isPending) return <Loading />;
  if (isAxiosError(board.error) && board.error.response?.status === 403) {
    return (
      <EmptyState
        icon={<Lightning />}
        title="Only owners and managers can open Automations"
        description="Ask the store's owner to give you the manager role."
      />
    );
  }
  if (board.isError) {
    return (
      <EmptyState
        icon={<Lightning />}
        title="Automations didn’t load"
        description={apiMessage(
          board.error,
          "Check your connection and try again.",
        )}
        primaryAction={{ label: "Try again", onClick: () => board.refetch() }}
      />
    );
  }

  const data = board.data;
  // One person's board is their deals: the shop's own would read as having
  // nothing waiting.
  const rules = data.rules.filter((r) => !person || DEAL_RULES.includes(r.key));
  const canPickPerson = data.seesEveryone && data.crm && data.team.length > 1;

  const flip = (rule: Automation) => {
    if (rule.mode === "off" && rule.needs) {
      show({ kind: "rule", rule: rule.key });
      return;
    }
    save.mutate(
      {
        rule: rule.key,
        // Back on, it asks first where it can: emailing customers by
        // itself is chosen in its settings, where they see how many.
        mode:
          rule.mode !== "off"
            ? "off"
            : rule.modes.includes("ask")
              ? "ask"
              : "auto",
      },
      {
        onError: (err) =>
          toast.error(apiMessage(err, "That didn’t save. Try again.")),
      },
    );
  };

  return (
    // Sized to the window, taking back the layout's padding at the sides
    // and foot, so the board scrolls and its cards' outlines aren't cut.
    <div className="automations-board -mx-3 -mb-20 flex h-[calc(100dvh-130px)] min-h-[420px] flex-col sm:-mx-5 md:-mb-6 md:h-[calc(100dvh-66px)]">
      <div className="shrink-0 px-3 sm:px-5">
        <PageHeader title="Automations">
          {canPickPerson && (
            <Select
              value={person ?? EVERYONE}
              onValueChange={(v) => setPerson(v === EVERYONE ? null : v)}
            >
              <SelectTrigger aria-label="Whose" className="w-36 px-3">
                <SelectValue />
              </SelectTrigger>
              <SelectContent align="end" className="max-h-80">
                <SelectItem value={EVERYONE}>Everyone</SelectItem>
                {data.team.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
          <Button variant="outline" onClick={() => show({ kind: "history" })}>
            What it did
          </Button>
          {!calm && (
            <Button
              variant="ghost"
              size="icon"
              aria-label={paused ? "Play" : "Pause"}
              title={paused ? "Play" : "Pause"}
              onClick={() => setPaused(!paused)}
            >
              {paused ? <Play /> : <Pause />}
            </Button>
          )}
        </PageHeader>
      </div>

      <AutomationsBoardView
        rules={rules}
        recent={data.recent}
        canManage={data.canManage}
        playing={!calm && !paused}
        held={open}
        onEdit={(rule) => show({ kind: "rule", rule })}
        onSee={(rule) => show({ kind: "waiting", rule })}
      />

      <Sheet open={open} onOpenChange={(o) => !o && close()}>
        <SheetContent
          aria-describedby={undefined}
          className="flex h-full w-full flex-col gap-0 bg-background p-0 sm:max-w-[550px]"
        >
          {view?.kind === "waiting" && (
            <WaitingPanel
              key={view.rule}
              storeId={storeId}
              rule={view.rule}
              board={data}
              person={person}
              onNext={(rule) => setView({ kind: "waiting", rule })}
              onClose={close}
            />
          )}
          {view?.kind === "rule" && (
            <RulePanel
              key={view.rule}
              storeId={storeId}
              rule={data.rules.find((r) => r.key === view.rule)!}
              team={data.team}
              onFlip={flip}
              onSee={() => setView({ kind: "waiting", rule: view.rule })}
            />
          )}
          {view?.kind === "history" && <HistoryPanel storeId={storeId} />}
        </SheetContent>
      </Sheet>
    </div>
  );
}
