"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Check } from "lucide-react";
import { toast } from "sonner";
import { FormSheet } from "@/shared/ui/form-sheet";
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
import { lastDayOf, monthLabel } from "../utils/months";
import { initials } from "./deal-card";
import { AdminCustomerCombobox } from "@/shared/ui/customer-combobox";
import {
  DealProductsEditor,
  editorTotal,
  linesToInput,
  type EditorLine,
} from "./deal-products-editor";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  storeId: string;
  /** The pipeline on screen, whose stages these are. */
  pipelineId?: string | null;
  stages: Stage[];
  /** A column's + button starts the deal there. */
  stageId?: string | null;
  canAssignOthers: boolean;
  currentUserId: string | null;
  /** Starts on this customer: "New deal for this customer" after a sale. */
  customerId?: string | null;
  /**
   * YYYY-MM: the earlier month the board is on. The deal is added to it,
   * on a day picked there, rather than to today's month.
   */
  openedMonth?: string | null;
};

/**
 * The quick-add, as a sheet from the right: with products in it the form
 * runs longer than a dialog should, and the sheet scrolls on its own
 * while the board stays in view behind it.
 */
export function QuickAddSheet(props: Props) {
  // Keyed so each opening starts empty.
  return (
    <QuickAddForm
      key={props.open ? `open:${props.stageId ?? ""}` : "closed"}
      {...props}
    />
  );
}

const followUpChoices = [
  { label: "Tomorrow", days: 1 },
  { label: "In 3 days", days: 3 },
  { label: "Next week", days: 7 },
];

function QuickAddForm({
  open,
  onOpenChange,
  storeId,
  pipelineId,
  stages,
  stageId,
  canAssignOthers,
  currentUserId,
  customerId: initialCustomerId,
  openedMonth,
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

  // Someone already in Customers, or a new one from a name and number.
  const [mode, setMode] = useState<"existing" | "new">("existing");
  const [customerId, setCustomerId] = useState(initialCustomerId ?? "");
  const [phone, setPhone] = useState("");
  const [name, setName] = useState("");
  const [declinedMatch, setDeclinedMatch] = useState<string | null>(null);
  const [lines, setLines] = useState<EditorLine[]>([]);
  const [title, setTitle] = useState("");
  // Empty means "the products' total"; typing makes it the deal's value.
  const [value, setValue] = useState("");
  const [source, setSource] = useState<DealSource>("whatsapp");
  const [stage, setStage] = useState(firstStage?.id ?? "");
  const [owner, setOwner] = useState(currentUserId ?? "");
  const [day, setDay] = useState(() =>
    addDays(today, firstStage?.followUpDays ?? 1),
  );
  const [openedOn, setOpenedOn] = useState(() =>
    openedMonth ? lastDayOf(openedMonth) : null,
  );

  const debouncedPhone = useDebounceValue(phone, 300);
  const match = useCustomerMatch(storeId, mode === "new" ? debouncedPhone : "");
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

  const products = linesToInput(lines);
  const productsTotal = editorTotal(lines);
  const typedValue = value.trim()
    ? Math.round(Number(value.replace(/,/g, "")) * 100)
    : null;
  const suggestedTitle =
    lines.length === 0
      ? ""
      : lines.length === 1
        ? lines[0].name
        : `${lines[0].name} and ${lines.length - 1} more`;
  const hasCustomer =
    mode === "existing" ? !!customerId : !!matched || !!name.trim();
  const canSubmit =
    hasCustomer &&
    !!stage &&
    (!!title.trim() || products.length > 0) &&
    (typedValue === null || Number.isFinite(typedValue));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!canSubmit) {
      toast.error(
        !hasCustomer
          ? "Pick a customer, or add a new one"
          : !stage
            ? "Pick a stage"
            : "Add a product, or give the deal a name",
      );
      return;
    }
    try {
      const created = await createDeal.mutateAsync({
        storeId,
        pipelineId: pipelineId ?? null,
        ...(mode === "existing"
          ? { customerId }
          : matched
            ? { customerId: matched.customer.id }
            : { customer: { name: name.trim(), phone: phone.trim() || null } }),
        title: title.trim() || null,
        products,
        // Left out, the deal's value follows its products, including any
        // added later on the deal's page.
        valueMinor: typedValue,
        source,
        stageId: stage,
        ownerUserId: owner || null,
        nextFollowUpOn: day,
        ...(openedOn ? { openedOn } : {}),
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
    <FormSheet
      open={open}
      title="New deal"
      onClose={() => onOpenChange(false)}
      onSubmit={submit}
      isSubmitting={createDeal.isPending}
      submitLabel="Add deal"
    >
      <div className="flex flex-col gap-[18px] pb-2">
        {openedMonth && openedOn && (
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="qa-opened">
              Came in{" "}
              <span className="font-normal text-muted-foreground">
                · adding to {monthLabel(openedMonth)}
              </span>
            </Label>
            <DayPickerButton
              id="qa-opened"
              value={openedOn}
              onChange={setOpenedOn}
              fromDay={`${openedMonth}-01`}
              untilDay={lastDayOf(openedMonth)}
              className="self-start"
            />
          </div>
        )}

        {mode === "existing" ? (
          <div className="flex flex-col gap-1.5">
            <div className="flex items-baseline justify-between">
              <Label>Customer</Label>
              <button
                type="button"
                onClick={() => setMode("new")}
                className="text-[13px] font-semibold text-primary hover:underline"
              >
                New customer
              </button>
            </div>
            <AdminCustomerCombobox
              storeId={storeId}
              value={customerId}
              onChange={setCustomerId}
              placeholder="Search by name, phone or email"
            />
          </div>
        ) : (
          <>
            <div className="flex flex-col gap-1.5">
              <div className="flex items-baseline justify-between">
                <Label htmlFor="qa-phone">WhatsApp number</Label>
                <button
                  type="button"
                  onClick={() => setMode("existing")}
                  className="text-[13px] font-semibold text-primary hover:underline"
                >
                  Pick an existing customer
                </button>
              </div>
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
          </>
        )}

        <div className="flex flex-col gap-1.5">
          <Label>What do they want?</Label>
          <DealProductsEditor
            storeId={storeId}
            lines={lines}
            onChange={setLines}
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="qa-title">
            Deal name{" "}
            {products.length > 0 && (
              <span className="font-normal text-muted-foreground">
                (optional)
              </span>
            )}
          </Label>
          <Input
            id="qa-title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={suggestedTitle || "Lobby refit"}
            maxLength={160}
          />
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="qa-value">
              Value{" "}
              <span className="font-normal text-muted-foreground">
                {products.length && !value.trim()
                  ? "(from the products)"
                  : "(optional)"}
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
                placeholder={
                  productsTotal
                    ? (productsTotal / 100).toLocaleString("en-NG")
                    : "0"
                }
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

      <p className="text-[12.5px] text-muted-foreground">
        Press{" "}
        <kbd className="rounded border bg-background px-1.5 font-sans">N</kbd>{" "}
        on the board to open this.
      </p>
    </FormSheet>
  );
}
