"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Button } from "@/shared/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { useFormatMoney } from "@/shared/utils/format-money";
import {
  useAddQuoteToDeal,
  useAssignableUsers,
  useQuoteDealOptions,
} from "../hooks/use-pipeline";

const NEW = "new";
const ME = "me";

/**
 * From a quote's page: adds the quote to one of its customer's live
 * deals, or opens a new deal from it. The customer's deals come first,
 * the newest picked, so the quote joins the deal already there rather
 * than starting a second one. What the deal takes, and where it moves,
 * is said before anything changes.
 */
export function AddQuoteToDealDialog({
  quoteId,
  quoteNumber,
  storeId,
  customerName,
  canCreateDeal,
  canAssignOthers,
  open,
  onOpenChange,
}: {
  quoteId: string;
  quoteNumber: string | null;
  storeId: string;
  customerName: string;
  /** "New deal from this quote" needs deals.create. */
  canCreateDeal: boolean;
  /** Owner can be someone else only for people who see every deal. */
  canAssignOthers: boolean;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const router = useRouter();
  const { wholeFromMinor } = useFormatMoney();
  const options = useQuoteDealOptions(quoteId, open);
  const people = useAssignableUsers(open && canAssignOthers ? storeId : null);
  const add = useAddQuoteToDeal(quoteId);

  const deals = options.data?.deals ?? [];
  const pipelines = options.data?.pipelines ?? [];
  const [choice, setChoice] = useState<string | null>(null);
  const [pipelineId, setPipelineId] = useState<string | null>(null);
  const [owner, setOwner] = useState(ME);

  // The newest live deal to begin with; a new deal only when there's none.
  const picked =
    choice ?? deals[0]?.id ?? (canCreateDeal && pipelines.length ? NEW : null);
  const pipeline =
    pipelines.find((p) => p.id === pipelineId) ?? pipelines[0] ?? null;
  const deal = deals.find((d) => d.id === picked) ?? null;
  const moveTo = picked === NEW ? pipeline?.moveTo : deal?.moveTo;
  const name = quoteNumber ?? "This quote";

  const close = () => {
    onOpenChange(false);
    setChoice(null);
    setPipelineId(null);
    setOwner(ME);
  };

  const submit = () => {
    if (!picked) return;
    add.mutate(
      picked === NEW
        ? {
            newDeal: {
              ...(pipeline ? { pipelineId: pipeline.id } : {}),
              ...(owner !== ME ? { ownerUserId: owner } : {}),
            },
          }
        : { dealId: picked },
      {
        onSuccess: ({ dealId, movedTo }) => {
          const moved = movedTo ? ` It moved to ${movedTo}.` : "";
          toast.success(
            picked === NEW
              ? `New deal opened from ${name}.${moved}`
              : `${name} added to ${deal?.title ?? "the deal"}.${moved}`,
            {
              action: {
                label: "Open",
                onClick: () => router.push(`/sales/pipeline/${dealId}`),
              },
            },
          );
          close();
        },
      },
    );
  };

  return (
    <Dialog open={open} onOpenChange={(o) => (o ? onOpenChange(o) : close())}>
      <DialogContent className="max-w-[500px] bg-background">
        <DialogHeader>
          <DialogTitle>Add {name} to a deal</DialogTitle>
          <DialogDescription>
            The deal takes this quote&apos;s products and total.
          </DialogDescription>
        </DialogHeader>

        <div className="mt-4">
          {options.isPending ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              Loading deals…
            </p>
          ) : (
            <div
              role="radiogroup"
              aria-label="Deal"
              className="max-h-[340px] divide-y overflow-y-auto rounded-[10px] border"
            >
              {deals.length > 0 && (
                <div className="bg-muted/40 px-3.5 py-2 text-[13.5px] font-medium text-muted-foreground">
                  {customerName}&apos;s open deals
                </div>
              )}
              {deals.map((d) => (
                <Choice
                  key={d.id}
                  on={picked === d.id}
                  onPick={() => setChoice(d.id)}
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">
                      {d.title}
                    </span>
                    <span className="block text-[13.5px] text-muted-foreground">
                      {d.stageName}
                      {d.ownerName ? ` · ${d.ownerName}` : " · Nobody yet"}
                    </span>
                  </span>
                  <span className="shrink-0 tabular-nums">
                    {wholeFromMinor(d.valueMinor, d.currency)}
                  </span>
                </Choice>
              ))}
              {canCreateDeal && pipelines.length > 0 && (
                <Choice on={picked === NEW} onPick={() => setChoice(NEW)}>
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">
                      New deal from this quote
                    </span>
                    <span className="block text-[13.5px] text-muted-foreground">
                      With {customerName} and the quote&apos;s products, at the
                      first stage.
                    </span>
                  </span>
                </Choice>
              )}
              {!deals.length && !canCreateDeal && (
                <p className="px-4 py-5 text-sm text-muted-foreground">
                  {customerName} has no open deals.
                </p>
              )}
            </div>
          )}

          {picked === NEW && (pipelines.length > 1 || canAssignOthers) && (
            <div className="mt-3 grid grid-cols-2 gap-3">
              {pipelines.length > 1 && (
                <label className="flex flex-col gap-1.5 text-[14px] font-medium">
                  Pipeline
                  <Select
                    value={pipeline?.id ?? ""}
                    onValueChange={setPipelineId}
                  >
                    <SelectTrigger className="h-9 w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {pipelines.map((p) => (
                        <SelectItem key={p.id} value={p.id}>
                          {p.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </label>
              )}
              {canAssignOthers && (
                <label className="flex flex-col gap-1.5 text-[14px] font-medium">
                  Owner
                  <Select value={owner} onValueChange={setOwner}>
                    <SelectTrigger className="h-9 w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={ME}>You</SelectItem>
                      {(people.data ?? [])
                        .filter((u) => !u.isYou)
                        .map((u) => (
                          <SelectItem key={u.id} value={u.id}>
                            {u.name}
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                </label>
              )}
            </div>
          )}

          {moveTo && (
            <p className="mt-3 text-[14px] text-muted-foreground">
              {name} is already further along, so the deal moves to{" "}
              <span className="font-semibold text-foreground">{moveTo}</span>.
            </p>
          )}
        </div>

        <DialogFooter className="mt-5">
          <Button type="button" variant="clean" onClick={close}>
            Cancel
          </Button>
          <Button
            type="button"
            disabled={!picked}
            isLoading={add.isPending}
            onClick={submit}
          >
            {picked === NEW ? "Open deal" : "Add to deal"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** One row of the list, as a radio. */
function Choice({
  on,
  onPick,
  children,
}: {
  on: boolean;
  onPick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={on}
      onClick={onPick}
      className={cn(
        "flex w-full items-center gap-3 px-3.5 py-3 text-left text-sm transition-colors",
        on ? "bg-primary/5" : "hover:bg-muted/60",
      )}
    >
      <span
        aria-hidden
        className={cn(
          "inline-flex size-[18px] shrink-0 items-center justify-center rounded-full",
          on ? "bg-primary" : "border-[1.5px] border-input bg-background",
        )}
      >
        {on && <span className="size-2 rounded-full bg-white" />}
      </span>
      {children}
    </button>
  );
}
