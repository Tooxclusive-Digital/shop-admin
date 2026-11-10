"use client";

import Link from "next/link";
import { ArrowLeftRight } from "lucide-react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useAuthPermissions } from "@/lib/auth/use-permissions";
import Loading from "@/shared/ui/loading";
import { EmptyState } from "@/shared/ui/empty-state";
import PageHeader from "@/shared/ui/page-header";
import { BackButton } from "@/shared/ui/back-button";
import { Badge } from "@/shared/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/ui/card";
import {
  getTransferStatusLabel,
  getTransferStatusVariant,
} from "@/shared/lib/status-variants";
import { useGetTransfer } from "../hooks/use-transfers";
import { TransferStepActions } from "./transfer-step-actions";
import { shortfallOf } from "../hooks/use-transfer-steps";
import { TransferAuditCard } from "./transfer-audit-card";

const TRANSFERS_HREF = "/inventory/transfers";

function formatDate(ts?: string | null) {
  if (!ts) return "—";
  const d = new Date(ts);
  return Number.isNaN(d.getTime()) ? ts : d.toLocaleString();
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="text-sm">{children}</div>
    </div>
  );
}

/** "Amaka Obi · 10/11/2026, 14:02", or whichever half is known. */
function byAt(name?: string | null, at?: string | null) {
  return [name, at ? formatDate(at) : null].filter(Boolean).join(" · ") || "—";
}

/**
 * One transfer: where it goes, what's in it, who did each step, and its
 * audit trail, laid out like the order page (details on the left, Audit
 * on the right). This person's next steps sit in the header.
 */
export function TransferDetailClient({ transferId }: { transferId: string }) {
  const axios = useAxiosAuth();
  const { session, status: authStatus } = useAuthPermissions();
  const { data: transfer, isLoading } = useGetTransfer(
    transferId,
    session,
    axios,
  );

  if (authStatus === "loading" || isLoading) return <Loading />;

  if (!transfer) {
    return (
      <EmptyState
        icon={<ArrowLeftRight />}
        title="Transfer not found"
        description="This transfer may belong to another company, or the link is no longer valid."
        primaryAction={{ label: "Back to transfers", href: TRANSFERS_HREF }}
      />
    );
  }

  const from = transfer.fromLocationName ?? "Unknown";
  const to = transfer.toLocationName ?? "Unknown";
  const activity = transfer.activity ?? [];
  const items = transfer.items ?? [];
  const units = items.reduce((n, it) => n + Number(it.quantity ?? 0), 0);
  // Past the draft, each line says what was sent, what arrived and what's
  // still short.
  const moving = !["requested", "pending"].includes(transfer.status);
  // Older transfers record completion only in their log.
  const receivedAt =
    transfer.completedAt ??
    activity.find((e) => e.kind === "status" && e.toStatus === "completed")?.at;

  return (
    <section className="space-y-6">
      <BackButton href={TRANSFERS_HREF} label="Back to transfers" />

      <PageHeader title={`${from} → ${to}`}>
        <TransferStepActions transfer={transfer} />
      </PageHeader>

      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <Card>
            <CardHeader className="flex flex-row items-start justify-between gap-4">
              <CardTitle className="text-base">Transfer summary</CardTitle>
              <Badge variant={getTransferStatusVariant(transfer.status)}>
                {getTransferStatusLabel(transfer.status)}
              </Badge>
            </CardHeader>

            <CardContent className="grid gap-3 sm:grid-cols-2">
              <Field label="From">{from}</Field>
              <Field label="To">{to}</Field>
              <Field label="Reference">{transfer.reference || "—"}</Field>
              <Field label="Created">{formatDate(transfer.createdAt)}</Field>
              {transfer.requestedBy && (
                <Field label="Requested">
                  {byAt(transfer.requestedByName, transfer.requestedAt)}
                </Field>
              )}
              {transfer.dispatchedAt && (
                <Field label="Dispatched">
                  {byAt(transfer.dispatchedByName, transfer.dispatchedAt)}
                </Field>
              )}
              {transfer.status === "completed" && receivedAt && (
                <Field label="Received">
                  {byAt(transfer.receivedByName, receivedAt)}
                </Field>
              )}
              {transfer.status === "cancelled" && transfer.cancelledAt && (
                <Field
                  label={
                    transfer.requestedBy && !transfer.dispatchedAt
                      ? "Declined or cancelled"
                      : "Cancelled"
                  }
                >
                  {byAt(transfer.cancelledByName, transfer.cancelledAt)}
                  {transfer.cancelReason ? (
                    <div className="text-muted-foreground">
                      {transfer.cancelReason}
                    </div>
                  ) : null}
                </Field>
              )}
              {transfer.notes && (
                <div className="sm:col-span-2">
                  <Field label="Notes">
                    <span className="whitespace-pre-wrap">
                      {transfer.notes}
                    </span>
                  </Field>
                </div>
              )}
            </CardContent>
          </Card>

          <section className="rounded-lg border bg-card">
            <div className="flex items-center justify-between border-b px-4 py-3">
              <h3 className="text-sm sm:text-base font-semibold">
                Items{" "}
                <span className="text-muted-foreground">({items.length})</span>
              </h3>
              <span className="text-sm text-muted-foreground tabular-nums">
                {units} unit{units !== 1 ? "s" : ""}
              </span>
            </div>

            <div className="divide-y">
              {items.length === 0 ? (
                <div className="p-4 text-sm text-muted-foreground">
                  No items on this transfer.
                </div>
              ) : (
                items.map((it) => {
                  const name = it.productName ?? "Deleted product";
                  return (
                    <div
                      key={it.id}
                      className="flex items-start justify-between gap-4 px-4 py-3"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <div className="text-sm font-medium wrap-break-word">
                          {it.productId ? (
                            <Link
                              href={`/products/${it.productId}`}
                              className="hover:underline"
                            >
                              {name}
                            </Link>
                          ) : (
                            name
                          )}
                        </div>
                        {it.variantTitle &&
                          it.variantTitle !== "Default Title" && (
                            <div className="text-xs text-muted-foreground">
                              {it.variantTitle}
                            </div>
                          )}
                        {it.sku && (
                          <div className="text-xs text-muted-foreground">
                            SKU: {it.sku}
                          </div>
                        )}
                      </div>
                      <div className="shrink-0 text-right">
                        <div className="text-sm font-semibold tabular-nums">
                          × {it.quantity}
                        </div>
                        {moving && <LineProgress line={it} />}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </section>
        </div>

        <div className="space-y-6">
          <TransferAuditCard
            activity={activity}
            fromLocationName={transfer.fromLocationName}
            toLocationName={transfer.toLocationName}
          />
        </div>
      </div>
    </section>
  );
}

/** Sent, received, damaged and short, for a line past the draft. */
function LineProgress({
  line,
}: {
  line: NonNullable<ReturnType<typeof useGetTransfer>["data"]>["items"][number];
}) {
  const sent = line.quantityDispatched ?? 0;
  const received = line.quantityReceived ?? 0;
  const damaged = line.quantityDamaged ?? 0;
  const writtenOff = line.quantityWrittenOff ?? 0;
  const returned = line.quantityReturned ?? 0;
  const short = shortfallOf(line);
  const parts = [
    sent !== line.quantity ? `${sent} sent` : null,
    `${received} received`,
    damaged ? `${damaged} damaged` : null,
    writtenOff ? `${writtenOff} written off` : null,
    returned ? `${returned} returned` : null,
    short ? `${short} short` : null,
  ].filter(Boolean);
  return (
    <div className="text-xs text-muted-foreground tabular-nums">
      {parts.join(" · ")}
    </div>
  );
}
