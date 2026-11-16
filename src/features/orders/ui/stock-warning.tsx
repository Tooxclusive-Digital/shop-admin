"use client";

import { useState } from "react";
import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  ArrowRightLeft,
  MapPin,
} from "lucide-react";

type ElsewhereLocation = {
  locationId: string;
  locationName: string;
  sellable: number;
};

type StockItem = {
  itemId: string;
  name: string;
  requested: number;
  sellable: number;
  shortfall: number;
  sufficient: boolean;
  availableElsewhere?: ElsewhereLocation[];
};

type Props = {
  insufficientItems: StockItem[];
  fulfillmentModel?: "stock_first" | "payment_first";
};

export function StockWarning({ insufficientItems, fulfillmentModel }: Props) {
  const [expanded, setExpanded] = useState(false);

  if (!insufficientItems.length) return null;

  const anyTransferable = insufficientItems.some(
    (i) => (i.availableElsewhere?.length ?? 0) > 0,
  );

  return (
    <div className="rounded-xl border border-amber-200 bg-amber-50 dark:border-amber-800 dark:bg-amber-950/40 overflow-hidden">
      {/* Header */}
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-amber-100/50 dark:hover:bg-amber-900/20 transition-colors"
      >
        <div className="flex items-center justify-center w-7 h-7 rounded-full bg-amber-100 dark:bg-amber-900/50 shrink-0">
          <AlertTriangle className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-xs font-semibold text-amber-900 dark:text-amber-200">
            {insufficientItems.length} item{insufficientItems.length > 1 ? "s" : ""} with insufficient stock
          </p>
          {anyTransferable && (
            <p className="text-[12px] text-amber-600 dark:text-amber-400 mt-0.5 flex items-center gap-1">
              <ArrowRightLeft className="h-3 w-3" />
              Stock available at other locations — transfer to fulfil
            </p>
          )}
        </div>
        {expanded ? (
          <ChevronUp className="h-4 w-4 text-amber-500 shrink-0" />
        ) : (
          <ChevronDown className="h-4 w-4 text-amber-500 shrink-0" />
        )}
      </button>

      {/* Expanded content */}
      {expanded && (
        <div className="border-t border-amber-200 dark:border-amber-800">
          <div className="divide-y divide-amber-100 dark:divide-amber-800/60">
            {insufficientItems.map((item) => (
              <div key={item.itemId} className="px-4 py-3 space-y-2.5">
                {/* Item row */}
                <div className="flex items-start gap-3">
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium text-amber-900 dark:text-amber-100 truncate">
                      {item.name}
                    </p>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-[12px] text-amber-600 dark:text-amber-400">
                        Requested: <span className="font-medium">{item.requested}</span>
                      </span>
                      <span className="text-amber-300 dark:text-amber-700">·</span>
                      <span className="text-[12px] text-amber-600 dark:text-amber-400">
                        Available: <span className="font-medium">{item.sellable}</span>
                      </span>
                    </div>
                  </div>
                  <div className="shrink-0 flex flex-col items-end gap-1">
                    <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-red-100 dark:bg-red-900/40 text-red-700 dark:text-red-400 text-[12px] font-semibold">
                      −{item.shortfall} short
                    </span>
                  </div>
                </div>

                {/* Transfer hint */}
                {(item.availableElsewhere?.length ?? 0) > 0 && (
                  <div className="rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 px-3 py-2 space-y-1.5">
                    <p className="text-[12px] font-medium text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
                      <ArrowRightLeft className="h-3 w-3" />
                      Can transfer from:
                    </p>
                    <div className="space-y-1">
                      {item.availableElsewhere!.map((loc) => (
                        <div
                          key={loc.locationId}
                          className="flex items-center justify-between"
                        >
                          <span className="flex items-center gap-1 text-[12px] text-emerald-700 dark:text-emerald-400">
                            <MapPin className="h-2.5 w-2.5 shrink-0" />
                            {loc.locationName}
                          </span>
                          <span className="text-[12px] font-semibold text-emerald-700 dark:text-emerald-400">
                            {loc.sellable} units
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Footer */}
          <div className="px-4 py-2.5 bg-amber-100/50 dark:bg-amber-900/20 border-t border-amber-200 dark:border-amber-800">
            <p className="text-[12px] text-amber-700 dark:text-amber-400">
              {fulfillmentModel === "payment_first" ? (
                <>
                  <span className="font-semibold">Payment first</span> — stock will be checked at fulfillment.
                </>
              ) : (
                <>
                  <span className="font-semibold">Stock first</span> — restock or transfer before submitting.
                </>
              )}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
