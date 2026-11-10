"use client";

import { ArrowLeftRight } from "lucide-react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useAuthPermissions } from "@/lib/auth/use-permissions";
import Loading from "@/shared/ui/loading";
import { EmptyState } from "@/shared/ui/empty-state";
import PageHeader from "@/shared/ui/page-header";
import { BackButton } from "@/shared/ui/back-button";
import { Badge } from "@/shared/ui/badge";
import {
  getTransferStatusLabel,
  getTransferStatusVariant,
} from "@/shared/lib/status-variants";
import { useGetTransfer } from "../hooks/use-transfers";
import { TransferStepActions } from "./transfer-step-actions";
import { TransferAuditCard } from "./transfer-audit-card";
import { TransferItemsSection } from "./transfer-items-section";
import { TransferSummary } from "./transfer-summary";

const TRANSFERS_HREF = "/inventory/transfers";

/**
 * One transfer: where it goes, what's in it, who did each step, and its
 * audit trail, laid out like the order page (details on the left, Audit
 * on the right). This person's next steps sit in the header; a request
 * or draft's items are edited in place.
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
  // Older transfers record completion only in their log.
  const receivedAt =
    transfer.completedAt ??
    activity.find((e) => e.kind === "status" && e.toStatus === "completed")?.at;

  return (
    <section className="space-y-6">
      <BackButton href={TRANSFERS_HREF} label="Back to transfers" />

      <PageHeader
        title={`${from} → ${to}`}
        titleAddon={
          <Badge variant={getTransferStatusVariant(transfer.status)}>
            {getTransferStatusLabel(transfer.status)}
          </Badge>
        }
      >
        <TransferStepActions transfer={transfer} />
      </PageHeader>

      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <TransferSummary transfer={transfer} receivedAt={receivedAt} />

          <TransferItemsSection transfer={transfer} />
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
