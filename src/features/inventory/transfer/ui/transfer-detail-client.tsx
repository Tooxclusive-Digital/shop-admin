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
import { TransferStatusActions } from "./transfer-row-actions";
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

/**
 * One transfer: where it goes, what's in it, and its audit trail, laid
 * out like the order page (details on the left, Audit on the right).
 * Update status and Edit items sit in the header, as on the list row.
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
  // Nothing left to do on a completed or cancelled transfer, so no
  // (disabled) Update status button either.
  const isFinished =
    transfer.status === "completed" || transfer.status === "cancelled";
  const items = transfer.items ?? [];
  const units = items.reduce((n, it) => n + Number(it.quantity ?? 0), 0);
  // The transfer row doesn't record when it completed; its log does.
  const completedAt =
    transfer.completedAt ??
    activity.find((e) => e.kind === "status" && e.toStatus === "completed")?.at;

  return (
    <section className="space-y-6">
      <BackButton href={TRANSFERS_HREF} label="Back to transfers" />

      <PageHeader
        title={`${from} → ${to}`}
        description={`Created ${formatDate(transfer.createdAt)}`}
      >
        {!isFinished && <TransferStatusActions transfer={transfer} />}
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
              {completedAt && (
                <Field label="Completed">{formatDate(completedAt)}</Field>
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
                      <div className="shrink-0 text-sm font-semibold tabular-nums">
                        × {it.quantity}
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
