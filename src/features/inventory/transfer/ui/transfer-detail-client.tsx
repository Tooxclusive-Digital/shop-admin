"use client";

import {
  ArrowLeftRight,
  Ban,
  CalendarDays,
  ClipboardList,
  FilePen,
  Hash,
  MapPin,
  PackageCheck,
  PackageOpen,
  StickyNote,
  Store,
  Truck,
  Warehouse,
  type LucideIcon,
} from "lucide-react";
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
import type { TransferDetail, TransferStatus } from "../types/transfer.type";
import { TransferStepActions } from "./transfer-step-actions";
import { TransferAuditCard } from "./transfer-audit-card";
import { TransferItemsSection } from "./transfer-items-section";

const TRANSFERS_HREF = "/inventory/transfers";

function formatDate(ts?: string | null) {
  if (!ts) return "—";
  const d = new Date(ts);
  return Number.isNaN(d.getTime()) ? ts : d.toLocaleString();
}

const LOCATION_ICON: Record<string, LucideIcon> = {
  warehouse: Warehouse,
  store: Store,
};

/** What the route line says between the two ends, by status. */
const STATUS_ICON: Record<TransferStatus, LucideIcon> = {
  requested: ClipboardList,
  pending: FilePen,
  in_transit: Truck,
  partially_received: PackageOpen,
  completed: PackageCheck,
  cancelled: Ban,
};

/** One fact on the summary: icon, label, value, on a single line. */
function Fact({
  icon: Icon,
  label,
  children,
  wide,
}: {
  icon: LucideIcon;
  label: string;
  children: React.ReactNode;
  wide?: boolean;
}) {
  return (
    <div className={wide ? "flex gap-2.5 sm:col-span-2" : "flex gap-2.5"}>
      <Icon className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
      <div className="min-w-0 text-sm">
        <span className="text-muted-foreground">{label}</span>{" "}
        <span className="wrap-break-word">{children}</span>
      </div>
    </div>
  );
}

/** A transfer end: the location's kind as an icon, its name below "From"/"To". */
function End({
  label,
  name,
  type,
  align,
}: {
  label: string;
  name: string;
  type?: string | null;
  align?: "end";
}) {
  const Icon = (type && LOCATION_ICON[type]) || MapPin;
  return (
    <div
      className={
        align === "end"
          ? "flex min-w-0 flex-row-reverse items-center gap-3 text-right"
          : "flex min-w-0 items-center gap-3"
      }
    >
      <div className="flex size-9 shrink-0 items-center justify-center rounded-md border bg-muted/50 text-muted-foreground">
        <Icon className="size-4" />
      </div>
      <div className="min-w-0">
        <div className="text-xs text-muted-foreground">{label}</div>
        <div className="text-sm font-medium wrap-break-word">{name}</div>
      </div>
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

/**
 * From → To with where it's at in between, then who did each step, one
 * line each. One block rather than a card with a title: the page title
 * already says what this is.
 */
function TransferSummary({
  transfer,
  receivedAt,
}: {
  transfer: TransferDetail;
  receivedAt?: string | null;
}) {
  const StatusIcon = STATUS_ICON[transfer.status] ?? ArrowLeftRight;
  const moving = transfer.status === "in_transit";
  return (
    <section className="rounded-lg border bg-card">
      <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3 px-4 py-4">
        <End
          label="From"
          name={transfer.fromLocationName ?? "Unknown"}
          type={transfer.fromLocationType}
        />
        <div className="flex flex-col items-center gap-1 px-1 text-muted-foreground">
          <div className="flex items-center gap-1.5">
            <span
              className={
                moving
                  ? "hidden h-px w-6 border-t border-dashed border-current sm:block"
                  : "hidden h-px w-6 bg-border sm:block"
              }
            />
            <StatusIcon
              className={moving ? "size-4 text-foreground" : "size-4"}
            />
            <span
              className={
                moving
                  ? "hidden h-px w-6 border-t border-dashed border-current sm:block"
                  : "hidden h-px w-6 bg-border sm:block"
              }
            />
          </div>
          <span className="text-[11px] whitespace-nowrap">
            {getTransferStatusLabel(transfer.status)}
          </span>
        </div>
        <End
          label="To"
          name={transfer.toLocationName ?? "Unknown"}
          type={transfer.toLocationType}
          align="end"
        />
      </div>

      <div className="grid gap-x-6 gap-y-2 border-t px-4 py-3 sm:grid-cols-2">
        {transfer.reference && (
          <Fact icon={Hash} label="Reference">
            {transfer.reference}
          </Fact>
        )}
        <Fact icon={CalendarDays} label="Created">
          {formatDate(transfer.createdAt)}
        </Fact>
        {transfer.requestedBy && (
          <Fact icon={ClipboardList} label="Requested">
            {byAt(transfer.requestedByName, transfer.requestedAt)}
          </Fact>
        )}
        {transfer.dispatchedAt && (
          <Fact icon={Truck} label="Dispatched">
            {byAt(transfer.dispatchedByName, transfer.dispatchedAt)}
          </Fact>
        )}
        {transfer.status === "completed" && receivedAt && (
          <Fact icon={PackageCheck} label="Received">
            {byAt(transfer.receivedByName, receivedAt)}
          </Fact>
        )}
        {transfer.status === "cancelled" && transfer.cancelledAt && (
          <Fact
            icon={Ban}
            label={
              transfer.requestedBy && !transfer.dispatchedAt
                ? "Declined or cancelled"
                : "Cancelled"
            }
            wide={!!transfer.cancelReason}
          >
            {byAt(transfer.cancelledByName, transfer.cancelledAt)}
            {transfer.cancelReason ? ` · ${transfer.cancelReason}` : null}
          </Fact>
        )}
        {transfer.notes && (
          <Fact icon={StickyNote} label="Notes" wide>
            <span className="whitespace-pre-wrap">{transfer.notes}</span>
          </Fact>
        )}
      </div>
    </section>
  );
}
