"use client";

import { useState } from "react";
import { dealSourceColor } from "@/shared/config/channel-colors";
import Link from "next/link";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import { Textarea } from "@/shared/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { useFormatMoney } from "@/shared/utils/format-money";
import { useAssignableUsers, useUpdateDeal } from "../hooks/use-pipeline";
import { SOURCE_LABELS } from "../config/pipeline-labels";
import type { DealDetail, DealSource } from "../types/pipeline.type";
import {
  daysBetween,
  daysSince,
  formatDay,
  lagosDayOf,
  lagosToday,
} from "../utils/follow-up-dates";
import { DayPickerButton } from "./day-picker-button";

export function SectionHeading({
  id,
  children,
  action,
}: {
  id: string;
  children: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div className="mb-1.5 flex items-baseline justify-between">
      <h2
        id={id}
        className="text-xs font-semibold tracking-[0.06em] text-muted-foreground uppercase"
      >
        {children}
      </h2>
      {action}
    </div>
  );
}

function Row({
  label,
  children,
  last,
}: {
  label: string;
  children: React.ReactNode;
  last?: boolean;
}) {
  return (
    <div
      className={`grid grid-cols-[104px_minmax(0,1fr)] gap-3 py-[9px] ${last ? "" : "border-b"}`}
    >
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="text-sm">{children}</dd>
    </div>
  );
}

export function DealDetails({ detail }: { detail: DealDetail }) {
  const [editing, setEditing] = useState(false);
  const { wholeFromMinor } = useFormatMoney();
  const { deal } = detail;
  const today = lagosToday();
  const chance = detail.stages.find(
    (s) => s.id === deal.stageId,
  )?.winProbability;
  const canEdit = detail.can.update && !deal.archivedAt;
  const update = useUpdateDeal(deal.id);
  const quote = deal.valueQuote;

  if (editing) {
    return (
      <EditDetails
        key={deal.version}
        detail={detail}
        onDone={() => setEditing(false)}
      />
    );
  }

  const neededIn = deal.neededBy ? daysBetween(today, deal.neededBy) : null;
  const openedAgo = daysSince(deal.createdAt, today);

  return (
    <section aria-labelledby="deal-details">
      <SectionHeading
        id="deal-details"
        action={
          canEdit ? (
            <button
              type="button"
              onClick={() => setEditing(true)}
              className="text-[14px] font-semibold text-primary hover:underline"
            >
              Edit
            </button>
          ) : null
        }
      >
        Details
      </SectionHeading>
      <dl>
        <Row label="Value">
          <span className="tabular-nums">
            {wholeFromMinor(deal.valueMinor, deal.currency)}
          </span>
          {chance !== undefined && (
            <span className="text-muted-foreground"> · {chance}% likely</span>
          )}
          {(quote || detail.products.length > 0) && (
            <div className="mt-0.5 text-[13.5px] text-muted-foreground">
              {deal.valueFollowsProducts ? (
                quote ? (
                  // The quote is the figure the customer was sent.
                  <>
                    From{" "}
                    <Link
                      href={`/sales/rfqs/${quote.id}`}
                      className="font-semibold text-foreground hover:underline"
                    >
                      {quote.quoteNumber ?? "the quote"}
                    </Link>
                    {quote.taxMinor > 0 &&
                      `, ${wholeFromMinor(quote.taxMinor, deal.currency)} tax included`}
                  </>
                ) : (
                  "From the products"
                )
              ) : (
                <>
                  Typed in.{" "}
                  {canEdit && (
                    <button
                      type="button"
                      onClick={() =>
                        update.mutate({
                          version: deal.version,
                          valueFollowsProducts: true,
                        })
                      }
                      className="font-semibold text-primary hover:underline"
                    >
                      {quote
                        ? "Use the quote's total"
                        : "Use the products' total"}
                    </button>
                  )}
                </>
              )}
            </div>
          )}
        </Row>
        <Row label="Needed by">
          {deal.neededBy ? (
            <>
              {formatDay(deal.neededBy, today)}
              {neededIn !== null && neededIn >= 0 && (
                <span className="text-muted-foreground">
                  {" "}
                  · {neededIn === 0 ? "today" : `in ${neededIn} days`}
                </span>
              )}
            </>
          ) : (
            <span className="text-muted-foreground">Not set</span>
          )}
        </Row>
        <Row label="Source">
          <span className="inline-flex items-center gap-2">
            <span
              aria-hidden
              className="size-2 shrink-0 rounded-full"
              style={{ backgroundColor: dealSourceColor(deal.source) }}
            />
            {SOURCE_LABELS[deal.source]}
          </span>
        </Row>
        <Row label="Wants">
          {deal.productInterest ?? (
            <span className="text-muted-foreground">Not noted</span>
          )}
        </Row>
        <Row label="Opened" last>
          {formatDay(lagosDayOf(deal.createdAt), today)}
          <span className="text-muted-foreground">
            {" "}
            ·{" "}
            {openedAgo === 0
              ? "today"
              : `${openedAgo} ${openedAgo === 1 ? "day" : "days"} ago`}
          </span>
        </Row>
      </dl>
    </section>
  );
}

function EditDetails({
  detail,
  onDone,
}: {
  detail: DealDetail;
  onDone: () => void;
}) {
  const { deal } = detail;
  const { symbol } = useFormatMoney();
  const update = useUpdateDeal(deal.id);
  const people = useAssignableUsers(deal.storeId);

  const [title, setTitle] = useState(deal.title);
  const [value, setValue] = useState(String(deal.valueMinor / 100));
  const [owner, setOwner] = useState(deal.owner?.id ?? "");
  const [neededBy, setNeededBy] = useState<string | null>(deal.neededBy);
  const [source, setSource] = useState<DealSource>(deal.source);
  const [wants, setWants] = useState(deal.productInterest ?? "");

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    const valueMinor = Math.round(Number(value.replace(/,/g, "") || 0) * 100);
    update.mutate(
      {
        version: deal.version,
        title: title.trim(),
        ...(Number.isFinite(valueMinor) && valueMinor !== deal.valueMinor
          ? { valueMinor }
          : {}),
        neededBy,
        source,
        productInterest: wants.trim() || null,
        ...(detail.can.changeOwner && owner !== (deal.owner?.id ?? "")
          ? { ownerUserId: owner || null }
          : {}),
      },
      { onSuccess: onDone },
    );
  };

  return (
    <form onSubmit={save} aria-labelledby="deal-details-edit">
      {/* Save and Cancel where Edit was as well as below, so a long form
          needn't be scrolled to the end to finish. */}
      <SectionHeading
        id="deal-details-edit"
        action={
          <span className="flex items-baseline gap-3">
            <button
              type="button"
              onClick={onDone}
              className="text-[14px] font-medium text-muted-foreground hover:text-foreground"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={update.isPending}
              className="text-[14px] font-semibold text-primary hover:underline disabled:opacity-60"
            >
              {update.isPending ? "Saving…" : "Save"}
            </button>
          </span>
        }
      >
        Edit details
      </SectionHeading>
      <div className="flex flex-col gap-3.5 pt-1.5">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="d-title">What it&apos;s for</Label>
          <Input
            id="d-title"
            value={title}
            maxLength={160}
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="d-value">Value</Label>
          <div className="flex h-10 items-center gap-1.5 rounded-md border px-3 focus-within:border-primary">
            <span className="text-muted-foreground">
              {symbol(deal.currency)}
            </span>
            <input
              id="d-value"
              inputMode="decimal"
              value={value}
              onChange={(e) => setValue(e.target.value.replace(/[^\d.,]/g, ""))}
              className="min-w-0 flex-1 bg-transparent tabular-nums outline-none"
            />
          </div>
        </div>
        {detail.can.changeOwner && (
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="d-owner">Owner</Label>
            <Select value={owner} onValueChange={setOwner}>
              <SelectTrigger id="d-owner" className="h-10 w-full">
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
        )}
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="d-needed">Needed by</Label>
          <div className="flex items-center gap-2">
            <DayPickerButton
              id="d-needed"
              value={neededBy}
              onChange={setNeededBy}
              fromDay={null}
              placeholder="No date"
            />
            {neededBy && (
              <button
                type="button"
                onClick={() => setNeededBy(null)}
                className="text-[14px] text-muted-foreground hover:text-foreground"
              >
                Clear
              </button>
            )}
          </div>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="d-source">Source</Label>
          <Select
            value={source}
            onValueChange={(v) => setSource(v as DealSource)}
          >
            <SelectTrigger id="d-source" className="h-10 w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {(Object.keys(SOURCE_LABELS) as DealSource[]).map((s) => (
                <SelectItem key={s} value={s}>
                  {SOURCE_LABELS[s]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="d-wants">What they want</Label>
          <Textarea
            id="d-wants"
            rows={3}
            value={wants}
            onChange={(e) => setWants(e.target.value)}
            placeholder="Lobby seating, two rugs, floor lamps"
          />
        </div>
        <div className="flex gap-2">
          <Button type="submit" isLoading={update.isPending}>
            Save
          </Button>
          <Button type="button" variant="clean" onClick={onDone}>
            Cancel
          </Button>
        </div>
      </div>
    </form>
  );
}
