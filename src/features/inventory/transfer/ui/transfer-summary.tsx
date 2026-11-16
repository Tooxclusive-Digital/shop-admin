import {
  ArrowLeftRight,
  Ban,
  CalendarDays,
  ClipboardList,
  FilePen,
  Hash,
  PackageCheck,
  PackageOpen,
  StickyNote,
  Truck,
  type LucideIcon,
} from "lucide-react";
import {
  getTransferStatusLabel,
  getTransferStatusVariant,
  statusBar,
} from "@/shared/lib/status-variants";
import { Fact, FactList } from "@/shared/ui/fact-list";
import { LocationRoute } from "@/shared/ui/location-route";
import type { TransferDetail, TransferStatus } from "../types/transfer.type";

/** What the route says between the two ends, by status. */
const STATUS_ICON: Record<TransferStatus, LucideIcon> = {
  requested: ClipboardList,
  pending: FilePen,
  in_transit: Truck,
  partially_received: PackageOpen,
  completed: PackageCheck,
  cancelled: Ban,
};

function formatDate(ts?: string | null) {
  if (!ts) return "—";
  const d = new Date(ts);
  return Number.isNaN(d.getTime()) ? ts : d.toLocaleString();
}

/** "Amaka Obi · 10/11/2026, 14:02", or whichever half is known. */
function byAt(name?: string | null, at?: string | null) {
  return [name, at ? formatDate(at) : null].filter(Boolean).join(" · ") || "—";
}

/**
 * From → To with where it's at in between, then who did each step, one
 * line each. One block rather than a card with a title: the page title
 * already says what this is.
 */
export function TransferSummary({
  transfer,
  receivedAt,
}: {
  transfer: TransferDetail;
  receivedAt?: string | null;
}) {
  return (
    // Its top edge in the transfer's status colour, as on invoices.
    <section
      className={`rounded-lg border border-t-[3px] bg-card ${statusBar(getTransferStatusVariant(transfer.status))}`}
    >
      <LocationRoute
        className="px-4 py-4"
        // Between stores, each end says whose it is.
        from={{
          label:
            transfer.crossStore && transfer.fromStoreName
              ? `From · ${transfer.fromStoreName}`
              : "From",
          name: transfer.fromLocationName ?? "Unknown",
          type: transfer.fromLocationType,
        }}
        to={{
          label:
            transfer.crossStore && transfer.toStoreName
              ? `To · ${transfer.toStoreName}`
              : "To",
          name: transfer.toLocationName ?? "Unknown",
          type: transfer.toLocationType,
        }}
        via={{
          icon: STATUS_ICON[transfer.status] ?? ArrowLeftRight,
          label: getTransferStatusLabel(transfer.status),
          active: transfer.status === "in_transit",
        }}
      />

      <FactList className="border-t px-4 py-3">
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
      </FactList>
    </section>
  );
}
