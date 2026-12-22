"use client";

import { useState } from "react";
import { Button } from "@/shared/ui/button";
import type { OrderEvent } from "../types/order.type";
import { H3 } from "@/shared/ui/typography";
import {
  type BadgeVariant,
  getOrderStatusLabel,
  getOrderStatusVariant,
} from "@/shared/lib/status-variants";
import { cn } from "@/lib/utils";
import { formatOrderDate } from "../lib/order-date";

const DEFAULT_VISIBLE = 3;

/**
 * Entries that carry no order status to take a colour from: what each
 * reads, and its colour. A delivery's are its own, as on Deliveries: blue
 * while it's being arranged, amber on the road, then green or red. The
 * customer and their loyalty points are changes to the order, so blue.
 */
const OWN_COLOUR_EVENTS: Record<string, { label: string; tone: BadgeVariant }> =
  {
    customer_updated: { label: "Customer updated", tone: "info" },
    loyalty_points_used: { label: "Loyalty points used", tone: "info" },
    delivery_created: { label: "Delivery started", tone: "info" },
    delivery_updated: { label: "Delivery updated", tone: "info" },
    shipping_updated: { label: "Shipping updated", tone: "info" },
    delivery_ready: { label: "Ready for delivery", tone: "info" },
    delivery_claimed: { label: "Delivery taken", tone: "info" },
    delivery_released: { label: "Delivery put back", tone: "info" },
    delivery_assigned: { label: "Delivery given to a rider", tone: "info" },
    delivery_out: { label: "Out for delivery", tone: "warning" },
    delivery_code_resent: {
      label: "Delivery code sent again",
      tone: "warning",
    },
    delivery_code_wrong: { label: "Wrong delivery code", tone: "danger" },
    delivery_delivered: { label: "Delivered", tone: "success" },
    delivery_failed: { label: "Couldn't deliver", tone: "danger" },
    delivery_cancelled: { label: "Delivery cancelled", tone: "danger" },
    delivery_reviewed: { label: "Delivery checked", tone: "success" },
  };

function formatEventType(type: string) {
  if (OWN_COLOUR_EVENTS[type]) return OWN_COLOUR_EVENTS[type].label;
  switch (type) {
    case "created":
      return "Created";
    case "marked_paid":
      return "Marked paid";
    case "fulfilled":
      return "Fulfilled";
    case "cancelled":
      return "Cancelled";
    // A cancelled order whose payment arrived after its stock hold ran out.
    case "reinstated":
      return "Reinstated";
    // A return or refund on an invoiced order.
    case "credit_note_issued":
      return "Credit note issued";
    // The replacement on an exchange couldn't be paid with its credit.
    case "exchange_credit_failed":
      return "Exchange credit not applied";
    default:
      // "status_changed" reads "Status changed".
      return getOrderStatusLabel(type);
  }
}

/** The dot beside an event, in the colour of the status it led to. */
function dotColor(event: OrderEvent) {
  const tone =
    OWN_COLOUR_EVENTS[event.type]?.tone ??
    (event.toStatus && getOrderStatusVariant(event.toStatus));
  switch (tone) {
    case "info":
      return "bg-sky-500";
    case "success":
      return "bg-emerald-500";
    case "warning":
      return "bg-amber-500";
    case "danger":
      return "bg-destructive";
    default:
      return "bg-muted-foreground/40";
  }
}

/** Who did it and what it says, or the change of status when it says nothing. */
function eventDetail(event: OrderEvent) {
  const change =
    event.fromStatus && event.toStatus && event.fromStatus !== event.toStatus
      ? `${getOrderStatusLabel(event.fromStatus)} to ${getOrderStatusLabel(event.toStatus)}`
      : null;
  return [event.actorName, event.message || change].filter(Boolean).join(" · ");
}

export function OrderAuditCard({ events }: { events?: OrderEvent[] }) {
  const list = events ?? [];
  const [showAll, setShowAll] = useState(false);

  const visible = showAll ? list : list.slice(0, DEFAULT_VISIBLE);
  const remaining = list.length - DEFAULT_VISIBLE;

  return (
    <div className="rounded-xl border">
      <H3 className="px-5 pt-4 text-base">History</H3>

      <div className="space-y-3 px-5 py-4">
        {list.length === 0 ? (
          <div className="text-sm text-muted-foreground">
            Nothing has happened on this order yet.
          </div>
        ) : (
          <>
            <ol>
              {visible.map((e, idx) => {
                const last = idx === visible.length - 1;
                const detail = eventDetail(e);
                return (
                  <li
                    key={e.id}
                    className={cn("relative pl-6", !last && "pb-5")}
                  >
                    {!last && (
                      <span
                        aria-hidden
                        className="absolute top-3 -bottom-1.5 left-1 w-px bg-border"
                      />
                    )}
                    <span
                      aria-hidden
                      className={cn(
                        "absolute top-1.5 left-0 size-[9px] rounded-full ring-4 ring-background",
                        dotColor(e),
                      )}
                    />
                    <div className="flex items-baseline justify-between gap-4">
                      <span className="text-sm font-medium">
                        {formatEventType(e.type)}
                      </span>
                      <span
                        className="shrink-0 text-[13px] text-muted-foreground tabular-nums"
                        title={e.ipAddress ? `From ${e.ipAddress}` : undefined}
                      >
                        {formatOrderDate(e.createdAt)}
                      </span>
                    </div>
                    {detail && (
                      <div className="mt-0.5 text-[13px] wrap-break-word text-muted-foreground">
                        {detail}
                      </div>
                    )}
                  </li>
                );
              })}
            </ol>

            {list.length > DEFAULT_VISIBLE && (
              <Button
                variant="ghost"
                size="sm"
                className="w-full text-xs text-muted-foreground mt-2"
                onClick={() => setShowAll((prev) => !prev)}
              >
                {showAll
                  ? "Show less"
                  : `Show ${remaining} more event${remaining !== 1 ? "s" : ""}`}
              </Button>
            )}
          </>
        )}
      </div>
    </div>
  );
}
