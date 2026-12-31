"use client";

import { useRouter } from "next/navigation";
import {
  Archive,
  Check,
  CheckCircle2,
  ExternalLink,
  RotateCcw,
  XCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/shared/ui/drawer";
import { useFormatMoney } from "@/shared/utils/format-money";
import { stageColors } from "../config/stage-colors";
import type { DealCard as Deal } from "../types/pipeline.type";
import { lagosToday, snoozeChoices } from "../utils/follow-up-dates";
import type { DealActions } from "./deal-actions";

/**
 * What pressing and holding a deal opens on a phone, where there's no
 * dragging between columns: every stage to move it to, and the rest of
 * the card's "⋯" menu, as a sheet from the bottom with thumb-sized rows.
 */
export function DealActionSheet({
  deal,
  archived,
  actions,
  onClose,
}: {
  deal: Deal | null;
  archived?: boolean;
  actions: DealActions;
  onClose: () => void;
}) {
  const router = useRouter();
  const { wholeFromMinor } = useFormatMoney();
  const colors = stageColors(actions.stages);
  const here = deal
    ? actions.stages.find((s) => s.id === deal.stageId)
    : undefined;
  const live = here?.type === "open" || here?.type === "on_hold";
  // A won deal can still have a follow-up someone set, to put off.
  const canSnooze = live || !!deal?.nextFollowUpAt;
  const moveTo = actions.stages.filter(
    (s) => s.type === "open" || s.type === "on_hold",
  );
  const won = actions.stages.find((s) => s.type === "won");
  const lost = actions.stages.find((s) => s.type === "lost");

  // Close first, so a dialog the action opens isn't under the sheet.
  const run = (fn: () => void) => {
    onClose();
    fn();
  };

  return (
    <Drawer open={!!deal} onOpenChange={(open) => !open && onClose()}>
      <DrawerContent className="bg-background">
        {deal && (
          <>
            <DrawerHeader className="text-left">
              <DrawerTitle className="text-base">
                {deal.customer.name}
              </DrawerTitle>
              <DrawerDescription>
                {deal.title} · {wholeFromMinor(deal.valueMinor, deal.currency)}
              </DrawerDescription>
            </DrawerHeader>

            <div className="overflow-y-auto px-4 pb-6">
              {archived ? (
                <SheetButton
                  onClick={() => run(() => actions.restore(deal))}
                  icon={<RotateCcw />}
                >
                  Restore to the board
                </SheetButton>
              ) : (
                <>
                  <SectionLabel>{live ? "Move to" : "Reopen in"}</SectionLabel>
                  <div className="overflow-hidden rounded-[10px] border">
                    {moveTo.map((s) => {
                      const current = s.id === deal.stageId;
                      return (
                        <button
                          key={s.id}
                          type="button"
                          disabled={current}
                          onClick={() =>
                            run(() => actions.requestMove(deal, s.id))
                          }
                          className="flex h-12 w-full items-center gap-3 border-b px-3.5 text-left text-sm last:border-b-0 active:bg-muted disabled:font-semibold"
                        >
                          <span
                            aria-hidden
                            className={cn(
                              "size-2.5 shrink-0 rounded-full",
                              colors.get(s.id),
                            )}
                          />
                          <span className="flex-1">{s.name}</span>
                          {current && (
                            <span className="inline-flex items-center gap-1 text-[13.5px] font-medium text-muted-foreground">
                              <Check className="size-3.5" />
                              Here now
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-2">
                    {won && here?.type !== "won" && (
                      <SheetButton
                        onClick={() =>
                          run(() => actions.requestMove(deal, won.id))
                        }
                        icon={<CheckCircle2 />}
                      >
                        Mark {won.name.toLowerCase()}
                      </SheetButton>
                    )}
                    {lost && here?.type !== "lost" && (
                      <SheetButton
                        onClick={() =>
                          run(() => actions.requestMove(deal, lost.id))
                        }
                        icon={<XCircle />}
                      >
                        Mark {lost.name.toLowerCase()}
                      </SheetButton>
                    )}
                  </div>

                  {canSnooze && (
                    <>
                      <SectionLabel>Snooze the next follow-up</SectionLabel>
                      <div className="flex flex-wrap gap-2">
                        {snoozeChoices(lagosToday()).map((c) => (
                          <Chip
                            key={c.label}
                            onClick={() =>
                              run(() => actions.snooze(deal, c.day))
                            }
                          >
                            {c.label}
                          </Chip>
                        ))}
                        <Chip
                          onClick={() => run(() => actions.pickSnoozeDay(deal))}
                        >
                          Pick a date…
                        </Chip>
                      </div>
                    </>
                  )}

                  <div className="mt-4 grid grid-cols-2 gap-2">
                    <SheetButton
                      onClick={() => run(() => actions.archive(deal))}
                      icon={<Archive />}
                    >
                      Archive
                    </SheetButton>
                    <SheetButton
                      onClick={() =>
                        run(() => router.push(`/sales/pipeline/${deal.id}`))
                      }
                      icon={<ExternalLink />}
                    >
                      Open deal
                    </SheetButton>
                  </div>
                </>
              )}
            </div>
          </>
        )}
      </DrawerContent>
    </Drawer>
  );
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <div className="mt-4 mb-2 text-xs font-semibold tracking-[0.06em] text-muted-foreground uppercase first:mt-0">
      {children}
    </div>
  );
}

function SheetButton({
  onClick,
  icon,
  children,
}: {
  onClick: () => void;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex h-12 w-full items-center justify-center gap-2 rounded-[10px] border text-[14.5px] font-semibold active:bg-muted [&_svg]:size-4 [&_svg]:text-muted-foreground"
    >
      {icon}
      {children}
    </button>
  );
}

function Chip({
  onClick,
  children,
}: {
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="h-10 rounded-full border px-4 text-sm font-medium active:bg-muted"
    >
      {children}
    </button>
  );
}
