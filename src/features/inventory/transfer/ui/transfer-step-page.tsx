"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeftRight, PackageOpen, Scale, Truck } from "lucide-react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useAuthPermissions } from "@/lib/auth/use-permissions";
import { BackButton } from "@/shared/ui/back-button";
import { Button } from "@/shared/ui/button";
import { Checkbox } from "@/shared/ui/checkbox";
import { EmptyState } from "@/shared/ui/empty-state";
import { FormActionBar } from "@/shared/ui/form-action-bar";
import { Input } from "@/shared/ui/input";
import Loading from "@/shared/ui/loading";
import { LocationRoute } from "@/shared/ui/location-route";
import Link from "next/link";
import { Textarea } from "@/shared/ui/textarea";
import { useGetTransfer } from "../hooks/use-transfers";
import {
  shortfallOf,
  stillExpected,
  useRunTransferStep,
  useTransferAbilities,
} from "../hooks/use-transfer-steps";
import type {
  DestinationVariant,
  TransferDetail,
} from "../types/transfer.type";

type Step = "dispatch" | "receive" | "settle";
type Line = TransferDetail["items"][number];

/** Each step's quantity columns: what a line starts at, and its ceiling. */
const FIELDS: Record<
  Step,
  { key: string; label: (t: TransferDetail) => string }[]
> = {
  dispatch: [{ key: "quantity", label: () => "Sending" }],
  receive: [
    { key: "received", label: () => "Received" },
    { key: "damaged", label: () => "Damaged" },
  ],
  settle: [
    { key: "writeOff", label: () => "Write off" },
    {
      key: "returnToOrigin",
      label: (t) => `Back to ${t.fromLocationName ?? "origin"}`,
    },
  ],
};

const TITLE: Record<Step, string> = {
  dispatch: "Dispatch transfer",
  receive: "Receive transfer",
  settle: "Settle shortfall",
};

/** What the route shows between the two ends on each step's page. */
const VIA: Record<
  Step,
  { icon: typeof Truck; label: string; active?: boolean }
> = {
  dispatch: { icon: Truck, label: "Dispatching" },
  receive: { icon: PackageOpen, label: "Receiving", active: true },
  settle: { icon: Scale, label: "Settling" },
};

const SUBMIT: Record<Step, string> = {
  dispatch: "Dispatch",
  receive: "Record receipt",
  settle: "Settle",
};

/** The number shown beside a line before any input: what it's at now. */
function context(step: Step, line: Line, stockOut: boolean) {
  if (step === "dispatch") return `${line.quantity} planned`;
  if (step === "receive") {
    const sent = stockOut ? (line.quantityDispatched ?? 0) : line.quantity;
    return `${sent} sent · ${line.quantityReceived ?? 0} in · ${stillExpected(line, stockOut)} expected`;
  }
  return `${shortfallOf(line)} short${line.quantityDamaged ? ` · ${line.quantityDamaged} damaged` : ""}`;
}

function initialValues(
  step: Step,
  line: Line,
  stockOut: boolean,
): Record<string, string> {
  if (step === "dispatch") return { quantity: String(line.quantity) };
  if (step === "receive")
    return {
      received: String(stillExpected(line, stockOut)),
      damaged: "0",
    };
  return { writeOff: "0", returnToOrigin: "0" };
}

/**
 * Dispatch, Receive or Settle, as a page of its own: one row per line with
 * what it's at now and the quantities for this step, a note, and the
 * action in the bottom bar.
 */
export function TransferStepPage({
  transferId,
  step,
}: {
  transferId: string;
  step: Step;
}) {
  const router = useRouter();
  const axios = useAxiosAuth();
  const { session, status: authStatus } = useAuthPermissions();
  const { data: transfer, isLoading } = useGetTransfer(
    transferId,
    session,
    axios,
  );
  const can = useTransferAbilities(transfer);
  const run = useRunTransferStep();

  const [values, setValues] = useState<Record<string, Record<string, string>>>(
    {},
  );
  const [notes, setNotes] = useState("");
  const [receiveNow, setReceiveNow] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const detailHref = `/inventory/transfers/${transferId}`;

  if (authStatus === "loading" || isLoading) return <Loading />;

  const allowed =
    !!transfer &&
    (step === "dispatch"
      ? can.dispatch
      : step === "receive"
        ? can.receive
        : can.settle);

  if (!transfer || !allowed) {
    return (
      <div className="max-w-3xl space-y-6">
        <BackButton href={detailHref} label="Back to transfer" />
        <EmptyState
          icon={<ArrowLeftRight />}
          title="Nothing to do here"
          description={
            transfer
              ? "This step isn't open on this transfer, or it's for someone at the other location."
              : "This transfer may belong to another company, or the link is no longer valid."
          }
          primaryAction={{ label: "Back to transfer", href: detailHref }}
        />
      </div>
    );
  }

  const stockOut = transfer.stockOut ?? true;
  const lines = (transfer.items ?? []).filter((l) =>
    step === "settle"
      ? shortfallOf(l) > 0
      : step === "receive"
        ? stillExpected(l, stockOut) > 0
        : true,
  );
  const valueOf = (line: Line, key: string) =>
    values[line.productVariantId]?.[key] ??
    initialValues(step, line, stockOut)[key];
  const setValue = (line: Line, key: string, v: string) =>
    setValues((prev) => ({
      ...prev,
      [line.productVariantId]: {
        ...initialValues(step, line, stockOut),
        ...prev[line.productVariantId],
        [key]: v,
      },
    }));
  const num = (line: Line, key: string) =>
    Math.max(0, Math.floor(Number(valueOf(line, key)) || 0));

  // Between stores: products this transfer copied into the destination
  // store, still Draft (docs/transfers/plan.md, phase 3). One per product.
  const newDrafts = [
    ...new Map(
      (transfer.items ?? [])
        .filter(
          (l) =>
            l.toVariantCreated &&
            l.toVariant &&
            l.toVariant.productStatus === "draft",
        )
        .map((l) => [l.toVariant!.productId, l.toVariant!]),
    ).values(),
  ];

  const from = transfer.fromLocationName ?? "the origin";
  const to = transfer.toLocationName ?? "the destination";

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      const notesOrUndefined = notes.trim() || undefined;
      if (step === "dispatch") {
        await run(transferId, "dispatch", {
          items: lines.map((l) => ({
            productVariantId: l.productVariantId,
            quantity: num(l, "quantity"),
          })),
          notes: notesOrUndefined,
          receiveNow: receiveNow || undefined,
        });
      } else if (step === "receive") {
        await run(transferId, "receive", {
          items: lines
            .map((l) => ({
              productVariantId: l.productVariantId,
              received: num(l, "received"),
              damaged: num(l, "damaged"),
            }))
            .filter((l) => l.received + l.damaged > 0),
          notes: notesOrUndefined,
        });
      } else {
        await run(transferId, "resolve", {
          items: lines
            .map((l) => ({
              productVariantId: l.productVariantId,
              writeOff: num(l, "writeOff"),
              returnToOrigin: num(l, "returnToOrigin"),
            }))
            .filter((l) => l.writeOff + l.returnToOrigin > 0),
          notes: notesOrUndefined,
        });
      }
      router.push(detailHref);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const fields = FIELDS[step];

  return (
    <div className="max-w-3xl space-y-6">
      <BackButton href={detailHref} label="Back to transfer" />

      <h1 className="text-xl font-semibold">{TITLE[step]}</h1>

      <LocationRoute
        className="rounded-lg border bg-card px-4 py-4"
        from={{
          label:
            transfer.crossStore && transfer.fromStoreName
              ? `From · ${transfer.fromStoreName}`
              : "From",
          name: from,
          type: transfer.fromLocationType,
        }}
        to={{
          label:
            transfer.crossStore && transfer.toStoreName
              ? `To · ${transfer.toStoreName}`
              : "To",
          name: to,
          type: transfer.toLocationType,
        }}
        via={VIA[step]}
      />

      {step === "receive" && newDrafts.length > 0 && (
        <NewDraftsNote
          storeName={transfer.toStoreName ?? "this store"}
          drafts={newDrafts}
        />
      )}

      <form onSubmit={onSubmit} className="space-y-6">
        <div className="divide-y rounded-lg border">
          <div className="hidden gap-3 px-4 py-2 text-xs text-muted-foreground sm:flex">
            <div className="flex-1">Item</div>
            {fields.map((f) => (
              <div key={f.key} className="w-28 text-right">
                {f.label(transfer)}
              </div>
            ))}
          </div>
          {lines.map((line) => {
            const name = line.productName ?? "Deleted product";
            const variant =
              line.variantTitle && line.variantTitle !== "Default Title"
                ? line.variantTitle
                : null;
            return (
              <div
                key={line.id}
                className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center"
              >
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-medium wrap-break-word">
                    {name}
                    {variant ? (
                      <span className="text-muted-foreground">
                        {" "}
                        · {variant}
                      </span>
                    ) : null}
                  </div>
                  <div className="text-xs text-muted-foreground tabular-nums">
                    {context(step, line, stockOut)}
                  </div>
                </div>
                <div className="flex gap-3">
                  {fields.map((f) => (
                    <label key={f.key} className="w-28 space-y-1 sm:space-y-0">
                      <span className="text-xs text-muted-foreground sm:hidden">
                        {f.label(transfer)}
                      </span>
                      <Input
                        type="number"
                        inputMode="numeric"
                        min={0}
                        step={1}
                        value={valueOf(line, f.key)}
                        onChange={(e) => setValue(line, f.key, e.target.value)}
                        className="text-right tabular-nums"
                        disabled={isSubmitting}
                        aria-label={`${f.label(transfer)}: ${name}`}
                      />
                    </label>
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        {step === "dispatch" && can.sendAndReceive && (
          <label className="flex items-start gap-3 text-sm">
            <Checkbox
              checked={receiveNow}
              onCheckedChange={(v) => setReceiveNow(v === true)}
              disabled={isSubmitting}
              className="mt-0.5"
            />
            <span>
              Received at {to} as well
              <span className="block text-muted-foreground">
                For when you&apos;re at both ends. Both steps are recorded under
                your name.
              </span>
            </span>
          </label>
        )}

        <div className="space-y-1.5">
          <label className="text-sm font-medium" htmlFor="step-notes">
            Note (optional)
          </label>
          <Textarea
            id="step-notes"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={2}
            maxLength={1000}
            placeholder={
              step === "dispatch"
                ? "Driver, vehicle, waybill…"
                : step === "receive"
                  ? "Anything about the delivery…"
                  : "Why it's written off or going back…"
            }
            disabled={isSubmitting}
          />
        </div>

        {error && (
          <div className="space-y-1 rounded-md border border-destructive/30 bg-destructive/10 p-3">
            {error.split(" | ").map((lineText, i) => (
              <p key={i} className="text-xs text-destructive">
                {lineText.trim()}
              </p>
            ))}
          </div>
        )}

        <FormActionBar>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Saving…" : SUBMIT[step]}
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => router.push(detailHref)}
            disabled={isSubmitting}
          >
            Cancel
          </Button>
        </FormActionBar>
      </form>
    </div>
  );
}

/**
 * On Receive, between stores: products the transfer created here, as
 * Drafts. The till and the website only sell published products, so each
 * needs checking (its price especially) and publishing on its page.
 */
function NewDraftsNote({
  storeName,
  drafts,
}: {
  storeName: string;
  drafts: DestinationVariant[];
}) {
  const n = drafts.length;
  return (
    <div className="space-y-2 rounded-lg border bg-card px-4 py-3">
      <p className="text-sm">
        {n === 1 ? "1 product is" : `${n} products are`} new to {storeName} with
        this transfer. {n === 1 ? "It's" : "They're"} saved as Draft: check{" "}
        {n === 1 ? "its" : "their"} price and publish {n === 1 ? "it" : "them"}{" "}
        to sell {n === 1 ? "it" : "them"} here.
      </p>
      <ul className="space-y-1">
        {drafts.map((d) => (
          <li key={d.productId} className="text-sm">
            <Link
              href={`/products/${d.productId}`}
              className="font-medium hover:underline"
            >
              {d.productName ?? "New product"}
            </Link>
            <span className="text-muted-foreground"> · Draft</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
