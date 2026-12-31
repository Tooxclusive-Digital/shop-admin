"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { toast } from "sonner";
import { PiUser } from "react-icons/pi";
import { cn } from "@/lib/utils";
import { AssistantMark } from "@/features/assistant/ui/assistant-mark";
import { apiMessage } from "@/features/pipeline/hooks/use-pipeline";
import { Button } from "@/shared/ui/button";
import { Checkbox } from "@/shared/ui/checkbox";
import { Label } from "@/shared/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { SheetFooter, SheetHeader, SheetTitle } from "@/shared/ui/sheet";
import { Switch } from "@/shared/ui/switch";
import { Textarea } from "@/shared/ui/textarea";
import { useDone } from "@/shared/hooks/use-done";
import {
  RULE_COPY,
  TRIGGER_ICON,
  cardLine,
  type FieldStep,
  type RuleField,
} from "../config/automation-copy";
import {
  useAutomationMutations,
  useAutomationsHistory,
  useSettingPreview,
} from "../hooks/use-automations";
import type {
  Automation,
  RuleConfig,
  RuleKey,
  RuleMode,
  TeamMember,
} from "../types/automations.type";
import { longWhen } from "../utils/dates";

/** The ones that write to customers, or close deals, on their own. */
const COUNTS_FIRST: RuleKey[] = ["reply", "quote", "invoice", "after", "quiet"];

const same = (a: RuleConfig, b: RuleConfig) =>
  Object.keys(b).every((k) => JSON.stringify(a[k]) === JSON.stringify(b[k]));

/**
 * One automation: its switch, what's waiting, then when it runs, what
 * SalesCenta AI does and what's left for a person, each line following
 * the settings under it. What it did lately is at the foot.
 */
export function RulePanel({
  storeId,
  rule,
  team,
  onFlip,
  onSee,
}: {
  storeId: string;
  rule: Automation;
  team: TeamMember[];
  onFlip: (rule: Automation) => void;
  onSee: () => void;
}) {
  const copy = RULE_COPY[rule.key];
  const { save } = useAutomationMutations(storeId);
  const { isDone, show } = useDone();
  const [mode, setMode] = useState<RuleMode | null>(null);
  const [changes, setChanges] = useState<RuleConfig>({});
  const [more, setMore] = useState(false);

  const on = rule.mode !== "off";
  const runs = rule.modes.filter((m) => m !== "off");
  const chosen =
    mode ?? (on ? rule.mode : runs.includes("ask") ? "ask" : "auto");
  const config = { ...rule.config, ...changes };
  const changed = !same(changes, {}) || !same(rule.config, config);
  const dirty = changed || (on && chosen !== rule.mode);

  const people = Array.isArray(config.people)
    ? team
        .filter((t) => (config.people as string[]).includes(t.id))
        .map((t) => t.name.split(" ")[0])
    : [];
  const words = copy.tell(config, chosen, people);
  const fields =
    copy.fields.length > 2 && !more ? copy.fields.slice(0, 1) : copy.fields;

  const counts =
    chosen === "auto" &&
    COUNTS_FIRST.includes(rule.key) &&
    (dirty || !on) &&
    !isDone;
  const preview = useSettingPreview(
    storeId,
    rule.key,
    { mode: chosen, config },
    counts,
  );

  const put = (key: string, value: unknown) =>
    setChanges((was) => ({ ...was, [key]: value }));

  const submit = () =>
    save.mutate(
      { rule: rule.key, mode: chosen, config },
      {
        onSuccess: () => {
          setMode(null);
          setChanges({});
          show();
        },
        onError: (err) =>
          toast.error(apiMessage(err, "That didn’t save. Try again.")),
      },
    );

  const Icon = TRIGGER_ICON[rule.key];
  const controls = (step: FieldStep) =>
    fields
      .filter((f) => f.step === step)
      .map((f) => (
        <Field
          key={f.key}
          rule={rule.key}
          field={f}
          value={config[f.key]}
          onChange={(v) => put(f.key, v)}
        />
      ));

  // Reviews and carts are plain switches, saved as they're flipped.
  const hasSettings = copy.fields.length > 0 || runs.length > 1;

  return (
    <>
      <SheetHeader className="shrink-0 border-b px-4 pt-6 pb-4">
        <div className="flex items-center gap-3">
          <SheetTitle className="text-[17px]">{copy.name}</SheetTitle>
          <Switch
            aria-label="On"
            checked={on}
            disabled={save.isPending || (!on && !!rule.needs)}
            onCheckedChange={() => {
              setMode(null);
              onFlip(rule);
            }}
          />
        </div>
      </SheetHeader>

      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-5">
        {rule.needs === "reviews_plugin" && !on && (
          <p className="mb-5 rounded-lg border px-3.5 py-3 text-sm">
            Reviews isn’t on for this store yet, so customers would have nowhere
            to leave one.{" "}
            <Link
              href="/plugins/reviews"
              className="font-medium text-primary underline-offset-4 hover:underline"
            >
              Turn on Reviews
            </Link>
          </p>
        )}
        {on && rule.waiting > 0 && (
          <button
            type="button"
            onClick={onSee}
            className="mb-5 flex min-h-11 w-full cursor-pointer items-center gap-1.5 rounded-lg bg-coral/10 py-2 pr-3 pl-3.5 text-left text-[15px] font-medium transition-colors hover:bg-coral/20"
          >
            <span className="min-w-0 flex-1">{cardLine(rule)}</span>
            Review
            <ChevronRight
              aria-hidden
              className="size-[15px] shrink-0 text-coral"
              strokeWidth={2.4}
            />
          </button>
        )}
        <ol>
          <Step title="When" text={words.when} icon={<Icon size={18} />}>
            {controls("when")}
          </Step>
          <Step
            title="SalesCenta AI"
            text={words.does}
            icon={<AssistantMark size={20} />}
          >
            {runs.length > 1 && (
              <div
                role="radiogroup"
                aria-label="How it runs"
                className="mt-3 grid grid-cols-2 gap-[3px] rounded-[10px] bg-muted p-[3px] dark:bg-foreground/[0.06]"
              >
                {(["auto", "ask"] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    role="radio"
                    aria-checked={chosen === m}
                    onClick={() => setMode(m)}
                    className={cn(
                      "h-8 cursor-pointer rounded-[7px] border border-transparent text-sm font-medium text-muted-foreground transition-colors max-md:h-10",
                      chosen === m &&
                        "border-border bg-background font-semibold text-foreground",
                    )}
                  >
                    {m === "auto" ? "Does it by itself" : "Asks me first"}
                  </button>
                ))}
              </div>
            )}
            {rule.key === "deals" && team.length > 0 && (
              <fieldset className="mt-3">
                <legend className="text-sm text-muted-foreground">
                  Give new deals to
                </legend>
                <div className="mt-1.5 divide-y rounded-md border">
                  {team.map((p) => {
                    const ids = (config.people as string[] | undefined) ?? [];
                    return (
                      <label
                        key={p.id}
                        className="flex cursor-pointer items-center gap-3 px-3 py-2.5 text-[15px]"
                      >
                        <Checkbox
                          checked={ids.includes(p.id)}
                          onCheckedChange={(tick) =>
                            put(
                              "people",
                              tick === true
                                ? [...ids, p.id]
                                : ids.filter((id) => id !== p.id),
                            )
                          }
                        />
                        {p.name}
                      </label>
                    );
                  })}
                </div>
                {people.length === 0 && (
                  <p className="mt-1.5 text-sm text-muted-foreground">
                    With nobody ticked, they go to whoever your pipeline
                    settings name.
                  </p>
                )}
              </fieldset>
            )}
            {controls("does")}
            {typeof config.message === "string" && (
              <div className="mt-3">
                <Label
                  htmlFor="automation-message"
                  className="text-sm font-normal text-muted-foreground"
                >
                  What the email says
                </Label>
                <Textarea
                  id="automation-message"
                  value={config.message}
                  maxLength={600}
                  onChange={(e) => put("message", e.target.value)}
                  className="mt-1.5 min-h-28 text-[15px] leading-relaxed md:text-[15px]"
                />
              </div>
            )}
          </Step>
          <Step
            last
            title="You"
            text={words.you ?? "Nothing"}
            icon={<PiUser size={18} />}
            yours={!!words.you}
          />
        </ol>
        <div className="flex flex-col items-start gap-2 pl-12 text-sm text-muted-foreground">
          {fields.length < copy.fields.length && (
            <Button
              variant="link"
              className="px-0"
              onClick={() => setMore(true)}
            >
              More settings
            </Button>
          )}
          {copy.note && fields.length === copy.fields.length && (
            <p>{copy.note}</p>
          )}
        </div>
        <Lately storeId={storeId} rule={rule} />
      </div>

      {hasSettings && (
        <SheetFooter className="mt-0 shrink-0 flex-row items-center justify-end gap-3 border-t px-4 py-4">
          {counts && preview.data && (
            <p className="mr-auto text-sm" aria-live="polite">
              {willDo(rule.key, preview.data.byItself, preview.data.credits)}
            </p>
          )}
          <Button
            className="shrink-0"
            onClick={submit}
            disabled={on && !dirty}
            isLoading={save.isPending}
            isDone={isDone}
            busyLabel="Saving"
            doneLabel="Saved"
          >
            {on ? "Save" : "Save and turn on"}
          </Button>
        </SheetFooter>
      )}
    </>
  );
}

/** The last few things it did, from the same record as "What it did". */
function Lately({ storeId, rule }: { storeId: string; rule: Automation }) {
  const history = useAutomationsHistory(storeId);
  const rows = (history.data ?? [])
    .filter((e) => e.rule === rule.key)
    .slice(0, 5);
  if (!rows.length) return null;
  return (
    <section className="mt-6 border-t pt-[18px] text-[14.5px]">
      <div className="mb-2.5 flex justify-between gap-4">
        <h3 className="font-semibold">What it did</h3>
        <span className="text-muted-foreground tabular-nums">
          {rule.done.week} done this week
        </span>
      </div>
      <ol className="flex flex-col gap-2.5">
        {rows.map((e) => (
          <li
            key={`${e.day}:${e.event}:${e.byItself}`}
            className="flex justify-between gap-4"
          >
            <span>{e.text}</span>
            <span className="shrink-0 text-muted-foreground">
              {longWhen(e.at)}
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}

/** What saving sets off, before they save it. */
function willDo(rule: RuleKey, n: number, credits: number) {
  if (rule === "quiet") {
    return n === 0
      ? "No deal closes straight away."
      : `${n} ${n === 1 ? "deal closes" : "deals close"} tomorrow morning.`;
  }
  if (n === 0) return "Nobody gets an email straight away.";
  return `${n} ${n === 1 ? "customer gets" : "customers get"} an email in its next round, using ${credits} credits. It sends from 10am to noon and 1pm to 3pm.`;
}

function Step({
  title,
  text,
  icon,
  yours = false,
  last = false,
  children,
}: {
  title: string;
  text: string;
  icon: React.ReactNode;
  /** Left for a person, so it's marked in pink like the board. */
  yours?: boolean;
  last?: boolean;
  children?: React.ReactNode;
}) {
  return (
    <li className="relative pb-6 pl-12">
      {!last && (
        <span
          aria-hidden
          className="absolute top-[34px] bottom-0 left-[16.25px] w-[1.5px] bg-primary/30"
        />
      )}
      <span
        aria-hidden
        className={cn(
          "absolute top-0 left-0 flex size-[34px] items-center justify-center rounded-[9px]",
          yours ? "bg-coral/10 text-coral" : "bg-primary/10 text-primary",
        )}
      >
        {icon}
      </span>
      <div className="text-sm text-muted-foreground">{title}</div>
      <div aria-live="polite" className="text-[15px] font-medium">
        {text}
      </div>
      {children}
    </li>
  );
}

function Field({
  rule,
  field,
  value,
  onChange,
}: {
  rule: RuleKey;
  field: RuleField;
  value: unknown;
  onChange: (value: string | number) => void;
}) {
  const id = `automation-${rule}-${field.key}`;
  return (
    <div className="mt-3">
      <Label htmlFor={id} className="text-sm font-normal text-muted-foreground">
        {field.label}
      </Label>
      <Select
        value={String(value)}
        onValueChange={(v) => {
          const option = field.options.find((o) => String(o.value) === v);
          if (option) onChange(option.value);
        }}
      >
        <SelectTrigger id={id} className="mt-1.5 w-full px-3">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {field.options.map((o) => (
            <SelectItem key={o.value} value={String(o.value)}>
              {o.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
