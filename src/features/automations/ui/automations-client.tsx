"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Lightning } from "./lightning";
import { Button } from "@/shared/ui/button";
import { EmptyState } from "@/shared/ui/empty-state";
import Loading from "@/shared/ui/loading";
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
import { useIsPhone } from "@/features/pipeline/utils/use-is-phone";
import {
  useAutomationMutations,
  useAutomations,
} from "../hooks/use-automations";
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
 * What SalesCenta does by itself, on one board: each automation with its
 * switch, what it last did, and what it needs someone for. Working
 * through what's waiting, and changing how one runs, happen in a sheet
 * over the board.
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
  const phone = useIsPhone();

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
  const rules = data.rules.filter((r) =>
    // A salesperson has no switches, so what's off is no use to them.
    !data.canManage && r.mode === "off"
      ? false
      : // One person's board is their deals: the shop's own would read as
        // having nothing waiting.
        !person || DEAL_RULES.includes(r.key),
  );
  const next = rules.find((r) => r.mode !== "off" && r.waiting > 0);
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
    // Edge to edge, past the padding the layout gives every page.
    <div className="automations-stage -mx-3 -mt-[18px] -mb-20 flex h-[calc(100dvh-110px)] min-h-[420px] flex-col sm:-mx-5 md:-mb-6 md:h-[calc(100dvh-48px)]">
      <div className="h-[62px] shrink-0 px-4 md:h-[78px] md:px-9">
        <div className="flex h-full max-w-[1240px] items-center justify-between gap-4">
          <h1 className="text-[20px] font-semibold tracking-[-.01em] md:text-[22px]">
            Automations
          </h1>
          <div className="flex items-center gap-3">
            {canPickPerson && (
              <Select
                value={person ?? EVERYONE}
                onValueChange={(v) => setPerson(v === EVERYONE ? null : v)}
              >
                <SelectTrigger
                  aria-label="Whose"
                  className="max-w-40 border-(--auto-edge) bg-transparent! px-3 text-white! hover:border-(--auto-glow) [&_svg]:text-white!"
                >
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
            {next ? (
              <Button
                className="bg-white text-[#04244a] hover:bg-[#dbeafb]"
                onClick={() => show({ kind: "waiting", rule: next.key })}
              >
                {phone
                  ? `Review ${data.waiting}`
                  : `Review ${data.waiting} waiting`}
              </Button>
            ) : (
              <span
                className="text-[14px] max-md:hidden"
                style={{ color: "var(--auto-soft)" }}
              >
                Nothing is waiting
              </span>
            )}
          </div>
        </div>
      </div>

      <AutomationsBoardView
        rules={rules}
        recent={data.recent}
        canManage={data.canManage}
        held={open}
        onEdit={(rule) => show({ kind: "rule", rule })}
        onSee={(rule) => show({ kind: "waiting", rule })}
        onFlip={flip}
        onHistory={() => show({ kind: "history" })}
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
            />
          )}
          {view?.kind === "history" && <HistoryPanel storeId={storeId} />}
        </SheetContent>
      </Sheet>
    </div>
  );
}
