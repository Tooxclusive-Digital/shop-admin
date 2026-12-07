"use client";

import { ArrowRightLeft } from "lucide-react";
import type { OrderGather } from "../types/order.type";

/**
 * What to bring to where the order ships from before it goes: an online
 * order holds what its location lacks at the store's other locations
 * (the merchant moves stock to fill orders). Nothing when it's all there.
 */
export function OrderGatherCard({
  gather,
  shipsFrom,
}: {
  gather?: OrderGather[];
  shipsFrom?: string | null;
}) {
  if (!gather?.length) return null;
  return (
    <section className="flex gap-3 rounded-lg border border-amber-500/40 bg-amber-500/5 px-4 py-3 text-sm">
      <ArrowRightLeft
        className="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-400"
        aria-hidden
      />
      <div className="min-w-0 space-y-2">
        <p className="font-medium">
          Bring these to {shipsFrom ?? "the shipping location"} before sending
        </p>
        <ul className="space-y-1.5">
          {gather.map((g) => (
            <li key={g.locationId}>
              <span className="text-muted-foreground">
                From {g.locationName}:
              </span>{" "}
              {g.items
                .map((i) => `${i.name} × ${i.quantity}`)
                .join(", ")}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
