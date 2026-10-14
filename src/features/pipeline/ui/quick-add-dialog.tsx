"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Check } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { cn } from "@/lib/utils";
import { useFormatMoney } from "@/shared/utils/format-money";
import { useDebounceValue } from "@/shared/hooks/use-debounce";
import {
  apiMessage,
  useAssignableUsers,
  useCreateDeal,
  useCustomerMatch,
} from "../hooks/use-pipeline";
import { QUICK_SOURCES, SOURCE_LABELS } from "../config/pipeline-labels";
import type { DealSource, Stage } from "../types/pipeline.type";
import {
  addDays,
  formatDay,
  formatShortDay,
  lagosDayOf,
  lagosToday,
} from "../utils/follow-up-dates";
import { DayPickerButton } from "./day-picker-button";
import { initials } from "./deal-card";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  storeId: string;
  stages: Stage[];
  /** A column's + button starts the deal there. */
  stageId?: string | null;
  canAssignOthers: boolean;
  currentUserId: string | null;
};

export function QuickAddDialog(props: Props) {
  return (
    <Dialog open={props.open} onOpenChange={props.onOpenChange}>
      <DialogContent className="max-w-[580px] bg-background p-0">
        {/* Keyed so each opening starts empty. */}
        {props.open && <QuickAddForm key={props.stageId ?? "new"} {...props} />}
      </DialogContent>
    </Dialog>
  );
}

const followUpChoices = [
  { label: "Tomorrow", days: 1 },
  { label: "In 3 days", days: 3 },
  { label: "Next week", days: 7 },
];

function QuickAddForm({
  onOpenChange,
  storeId,
  stages,
  stageId,
  canAssignOthers,
  currentUserId,
}: Props) {
  const router = useRouter();
  const today = lagosToday();
  const { wholeFromMinor, symbol } = useFormatMoney();
  const openStages = useMemo(
    () => stages.filter((s) => s.type === "open"),
    [stages],
  );
  const firstStage =
    openStages.find((s) => s.id === stageId) ?? openStages[0] ?? null;

  const [phone, setPhone] = useState("");
  const [name, setName] = useState("");
  const [declinedMatch, setDeclinedMatch] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [value, setValue] = useState("");
  const [source, setSource] = useState<DealSource>("whatsapp");
  const [stage, setStage] = useState(firstStage?.id ?? "");
  const [owner, setOwner] = useState(currentUserId ?? "");
  const [day, setDay] = useState(() =>
    addDays(today, firstStage?.followUpDays ?? 1),
  );

  const debouncedPhone = useDebounceValue(phone, 300);
  const match = useCustomerMatch(storeId, debouncedPhone);
  const people = useAssignableUsers(storeId);
  const createDeal = useCreateDeal();

  const matched =
    match.data?.customer && declinedMatch !== match.data.customer.id
      ? match.data
      : null;
  const firstName = matched?.customer.displayName.split(/\s+/)[0] ?? "";

  const pickStage = (id: string) => {
    setStage(id);
    const s = openStages.find((x) => x.id === id);
    setDay(addDays(today, s?.followUpDays ?? 1));
  };

  const valueMinor = Math.round(Number(value.replace(/,/g, "") || 0) * 100);
  const canSubmit =
    !!title.trim() &&
    !!stage &&
    (matched ? true : !!name.trim()) &&
    Number.isFinite(valueMinor);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!canSubmit) return;
    try {
      const created = await createDeal.mutateAsync({
        storeId,
        ...(matched
          ? { customerId: matched.customer.id }
          : { customer: { name: name.trim(), phone: phone.trim() || null } }),
        title: title.trim(),
        valueMinor,
        source,
        stageId: stage,
        ownerUserId: owner || null,
        nextFollowUpOn: day,
      });
      onOpenChange(false);
      toast.success(`Added ${created.customer?.displayName ?? "the deal"}`, {
        action: {
          label: "Open",
          onClick: () => router.push(`/sales/pipeline/${created.deal.id}`),
        },
      });
    } catch (err) {
      toast.error(apiMessage(err, "Couldn't add the deal"));
    }
  };

  return (
    <form onSubmit={submit}>
      <DialogHeader className="px-6 pt-5">
        <DialogTitle>New deal</DialogTitle>
      </DialogHeader>

      <div className="flex max-h-[70vh] flex-col gap-[18px] overflow-y-auto px-6 pt-3 pb-5">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="qa-phone">WhatsApp number</Label>
          <div className="flex h-10 overflow-hidden rounded-md border focus-within:border-primary focus-within:ring-[3px] focus-within:ring-primary/10">
            <span className="flex items-center border-r bg-muted px-2.5 text-sm font-medium">
              +234
            </span>
            <input
              id="qa-phone"
              autoFocus
              inputMode="tel"
              autoComplete="off"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="803 456 7812"
              className="min-w-0 flex-1 bg-transparent px-3 text-[15px] tabular-nums outline-none"
            />
          </div>

          {matched && (
            <div className="mt-1 flex items-center gap-3 rounded-[10px] border bg-muted px-3.5 py-3">
              <span className="inline-flex size-[34px] shrink-0 items-center justify-center rounded-full bg-secondary text-xs font-semibold">
                {initials(matched.customer.displayName)}
              </span>
              <div className="min-w-0 flex-1">
                <div className="text-sm font-semibold">
                  {matched.customer.displayName}
                </div>
                <div className="text-[12.5px] text-muted-foreground">
                  {matched.stats.ordersCount}{" "}
                  {matched.stats.ordersCount === 1 ? "order" : "orders"} ·{" "}
                  {wholeFromMinor(
                    matched.stats.spentMinor,
                    matched.stats.currency,
                  )}{" "}
                  spent
                  {matched.stats.lastOrderAt &&
                    ` · last order ${formatShortDay(lagosDayOf(matched.stats.lastOrderAt))}`}
                </div>
                {matched.openDeal && (
                  <div className="mt-0.5 text-[12.5px] text-muted-foreground">
                    Has an open deal: {matched.openDeal.title}, in{" "}
                    {matched.openDeal.stageName}
                  </div>
                )}
              </div>
              <span className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md bg-primary px-2.5 text-[12.5px] font-semibold text-primary-foreground">
                <Check className="size-3.5" aria-hidden />
                Matched
              </span>
            </div>
          )}
          {matched && (
            <button
              type="button"
              onClick={() => setDeclinedMatch(matched.customer.id)}
              className="self-start text-[13px] font-semibold text-primary hover:underline"
            >
              Not {firstName}? Add a new customer
            </button>
          )}
        </div>

        {!matched && (
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="qa-name">Name</Label>
            <Input
              id="qa-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Who is it?"
            />
          </div>
        )}

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="qa-want">What do they want?</Label>
          <Input
            id="qa-want"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="King bed and mattress"
            maxLength={160}
          />
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="qa-value">
              Value{" "}
              <span className="font-normal text-muted-foreground">
                (optional)
              </span>
            </Label>
            <div className="flex h-10 items-center gap-1.5 rounded-md border px-3 focus-within:border-primary">
              <span className="text-muted-foreground">{symbol()}</span>
              <input
                id="qa-value"
                inputMode="decimal"
                value={value}
                onChange={(e) =>
                  setValue(e.target.value.replace(/[^\d.,]/g, ""))
                }
                placeholder="0"
                className="min-w-0 flex-1 bg-transparent text-[15px] tabular-nums outline-none"
              />
            </div>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="qa-owner">Owner</Label>
            <Select
              value={owner}
              onValueChange={setOwner}
              disabled={!canAssignOthers}
            >
              <SelectTrigger id="qa-owner" className="h-10 w-full">
                <SelectValue placeholder="Choose someone" />
              </SelectTrigger>
              <SelectContent>
                {(people.data ?? []).map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.name}
                    {p.isYou ? " (you)" : ""}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <fieldset>
          <legend className="mb-2 text-sm font-medium">Source</legend>
          <div className="flex flex-wrap gap-1.5">
            {QUICK_SOURCES.map((s) => (
              <button
                key={s}
                type="button"
                aria-pressed={source === s}
                onClick={() => setSource(s)}
                className={cn(
                  "h-8 rounded-lg border px-3 text-[13px] transition-colors",
                  source === s
                    ? "border-primary bg-primary/10 font-semibold text-primary"
                    : "font-medium hover:bg-muted",
                )}
              >
                {SOURCE_LABELS[s]}
              </button>
            ))}
          </div>
        </fieldset>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-[170px_minmax(0,1fr)]">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="qa-stage">Stage</Label>
            <Select value={stage} onValueChange={pickStage}>
              <SelectTrigger id="qa-stage" className="h-10 w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {openStages.map((s) => (
                  <SelectItem key={s.id} value={s.id}>
                    {s.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <fieldset className="flex min-w-0 flex-col gap-1.5">
            <legend className="mb-1.5 text-sm font-medium">
              Next follow-up{" "}
              <span className="font-normal text-muted-foreground">
                · {formatDay(day)}
              </span>
            </legend>
            <div className="inline-flex gap-0.5 self-start rounded-lg border bg-muted p-[3px] whitespace-nowrap">
              {followUpChoices.map((c) => {
                const d = addDays(today, c.days);
                return (
                  <button
                    key={c.label}
                    type="button"
                    aria-pressed={day === d}
                    onClick={() => setDay(d)}
                    className={cn(
                      "h-8 rounded-md px-2.5 text-[13px]",
                      day === d
                        ? "bg-primary font-semibold text-primary-foreground"
                        : "font-medium hover:bg-background",
                    )}
                  >
                    {c.label}
                  </button>
                );
              })}
              <DayPickerButton
                value={null}
                onChange={setDay}
                placeholder=""
                ariaLabel="Pick a date"
                className="h-8 w-[34px] justify-center border-0 bg-transparent px-0"
              />
            </div>
          </fieldset>
        </div>
      </div>

      <DialogFooter className="items-center border-t bg-muted/60 px-6 py-3.5 sm:justify-between">
        <span className="hidden text-[12.5px] text-muted-foreground sm:inline">
          Press{" "}
          <kbd className="rounded border bg-background px-1.5 font-sans">N</kbd>{" "}
          on the board to open this
        </span>
        <div className="flex gap-2">
          <Button
            type="button"
            variant="clean"
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            disabled={!canSubmit}
            isLoading={createDeal.isPending}
          >
            Add deal
          </Button>
        </div>
      </DialogFooter>
    </form>
  );
}
