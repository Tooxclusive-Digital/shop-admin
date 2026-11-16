"use client";

import { useState } from "react";
import { EDGE } from "@/shared/config/section-edges";
import { Button } from "@/shared/ui/button";
import { Separator } from "@/shared/ui/separator";
import { H3 } from "@/shared/ui/typography";
import type {
  TransferActivity,
  TransferActivityItemChange,
} from "../types/transfer.type";

const DEFAULT_VISIBLE = 5;

function when(ts: string) {
  const d = new Date(ts);
  return Number.isNaN(d.getTime()) ? ts : d.toLocaleString();
}

// Each step's entry, named as the person did it (docs/transfers/plan.md).
const STEP_TITLE: Record<string, string> = {
  requested: "Requested",
  accepted: "Request accepted",
  declined: "Request declined",
  dispatched: "Dispatched",
  received: "Received",
  resolved: "Shortfall settled",
  cancelled: "Cancelled",
  recalled: "Recalled",
};

function title(e: TransferActivity) {
  if (e.step && STEP_TITLE[e.step]) return STEP_TITLE[e.step];
  switch (e.kind) {
    case "created":
      return "Created";
    case "items":
      return e.itemChanges.some((c) => c.before === null)
        ? "Items set"
        : "Items edited";
    case "status":
      if (e.fromStatus === e.toStatus) return e.note ? "Note added" : "Updated";
      switch (e.toStatus) {
        case "in_transit":
          return "Marked in transit";
        case "completed":
          return "Completed";
        case "cancelled":
          return "Cancelled";
        case "pending":
          return "Moved back to pending";
        default:
          return "Status changed";
      }
    default:
      return "Updated";
  }
}

function label(c: TransferActivityItemChange) {
  // A single-variant product's variant is "Default Title": not worth showing.
  const name = [c.productName, c.variantTitle]
    .filter((p) => p && p !== "Default Title")
    .join(" — ");
  return name || c.sku || "Deleted product";
}

function lineChange(c: TransferActivityItemChange) {
  if (c.before === null) return `${label(c)} × ${c.after}`;
  if (c.before === 0) return `Added ${label(c)} × ${c.after}`;
  if (c.after === 0) return `Removed ${label(c)} (was ${c.before})`;
  return `${label(c)}: ${c.before} → ${c.after}`;
}

type Props = {
  activity: TransferActivity[];
  fromLocationName: string | null;
  toLocationName: string | null;
};

/**
 * The transfer's audit trail, newest first, laid out like the order
 * page's Audit card: what happened, who did it and when, and for items
 * edits the lines that changed.
 */
export function TransferAuditCard({
  activity,
  fromLocationName,
  toLocationName,
}: Props) {
  const [showAll, setShowAll] = useState(false);

  const visible = showAll ? activity : activity.slice(0, DEFAULT_VISIBLE);
  const remaining = activity.length - DEFAULT_VISIBLE;

  return (
    // Beside the summary at the top of a transfer, so it gets history's edge.
    <div className={`border rounded-lg p-2 ${EDGE.history}`}>
      <H3 className="text-base mb-2 px-4">Audit</H3>

      <div className="space-y-3 p-3">
        {activity.length === 0 ? (
          <div className="text-sm text-muted-foreground">
            No audit events yet.
          </div>
        ) : (
          <>
            <div className="space-y-5">
              {visible.map((e, idx) => {
                const units = e.itemChanges.reduce((n, c) => n + c.after, 0);


                return (
                  <div key={e.id} className="space-y-2">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-sm font-medium">{title(e)}</div>
                        <div className="text-xs text-muted-foreground">
                          {e.by ? `${e.by} · ` : ""}
                          {when(e.at)}
                        </div>
                      </div>


                    </div>

                    {e.kind === "created" && e.itemChanges.length > 0 && (
                      <div className="text-xs text-muted-foreground">
                        {e.itemChanges.length} item
                        {e.itemChanges.length !== 1 ? "s" : ""}, {units} unit
                        {units !== 1 ? "s" : ""}
                      </div>
                    )}

                    {e.kind === "items" && e.itemChanges.length > 0 && (
                      <ul className="space-y-0.5 text-xs text-muted-foreground">
                        {e.itemChanges.map((c) => (
                          <li key={c.productVariantId}>{lineChange(c)}</li>
                        ))}
                      </ul>
                    )}

                    {/* Before the steps, completing moved all the stock at
                        once. A step's own note says what it moved. */}
                    {e.kind === "status" &&
                      !e.step &&
                      e.toStatus === "completed" &&
                      e.fromStatus !== "completed" && (
                        <div className="text-xs text-muted-foreground">
                          Stock moved from {fromLocationName ?? "the origin"} to{" "}
                          {toLocationName ?? "the destination"}.
                        </div>
                      )}

                    {e.note ? (
                      <div className="text-xs text-muted-foreground whitespace-pre-wrap">
                        Note: {e.note}
                      </div>
                    ) : null}

                    {idx !== visible.length - 1 ? <Separator /> : null}
                  </div>
                );
              })}
            </div>

            {activity.length > DEFAULT_VISIBLE && (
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
