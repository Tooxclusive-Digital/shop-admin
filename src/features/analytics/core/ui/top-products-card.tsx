/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { AppImage } from "@/shared/ui/app-image";
import { Package } from "lucide-react";
import { useMemo } from "react";
import Link from "next/link";
import { Skeleton } from "@/shared/ui/skeleton";
import { AnalyticsPanel, PanelEmpty } from "./analytics-panel";

import { CommerceTopProductRow } from "../../overview/types/commerce-analytics.type";

export function TopProductsCard({
  rows: incomingRows,
  isLoading,
}: {
  rows: CommerceTopProductRow[] | null | undefined;
  isLoading?: boolean;
}) {
  // normalize + fill defaults (in case API returns partial fields)
  const rows: CommerceTopProductRow[] = useMemo(() => {
    const data = incomingRows ?? [];
    return data.map((r: any) => ({
      productId: r.productId ?? null,
      variantId: r.variantId ?? null,
      productName: r.productName ?? null,
      variantTitle: r.variantTitle ?? null,
      quantity: r.quantity ?? 0,
      revenueMinor: r.revenueMinor ?? 0,
      imageUrl: r.imageUrl ?? null,
      currency: r.currency ?? "NGN",
      categories: r.categories ?? [],
      price: r.price ?? null,
    }));
  }, [incomingRows]);

  const sortedRows = useMemo(() => {
    return [...rows].sort(
      (a, b) => (b.revenueMinor ?? 0) - (a.revenueMinor ?? 0),
    );
  }, [rows]);

  return (
    <AnalyticsPanel
      title="Top products"
      action={{
        href: { pathname: "/analytics/pages", query: { tab: "top-products" } },
      }}
      className="h-full"
    >
      {/* Body */}
      {isLoading ? (
        <div className="py-2">
          <Skeleton className="h-64 w-full rounded-lg" />
        </div>
      ) : !sortedRows.length ? (
        <PanelEmpty icon={<Package />}>
          No products sold in this period yet.
        </PanelEmpty>
      ) : (
        <div className="divide-y">
          {sortedRows.map((r) => {
            const name = r.productName || "—";
            const variant = r.variantTitle ? ` — ${r.variantTitle}` : "";
            const cats = r.categories ?? [];

            return (
              <div
                key={`${r.productId ?? "p"}-${r.variantId ?? "v"}-${name}`}
                className="grid grid-cols-[minmax(0,1fr)_80px] items-center gap-6 py-3 text-sm"
              >
                {/* LEFT: product */}
                <div className="flex min-w-0 items-center gap-3">
                  <div className="h-9 w-9 shrink-0 overflow-hidden rounded-md border bg-muted/30">
                    {r.imageUrl ? (
                      <AppImage
                        width={36}
                        height={36}
                        src={r.imageUrl}
                        alt={name}
                        className="h-full w-full object-cover"
                      />
                    ) : null}
                  </div>

                  <div className="min-w-0 text-sm">
                    {r.productId ? (
                      <Link
                        href={`/products/${r.productId}`}
                        className="font-medium text-foreground hover:underline"
                      >
                        <span className="truncate block">
                          {name}
                          <span className="font-normal text-muted-foreground text-xs">
                            {variant}
                          </span>
                        </span>
                      </Link>
                    ) : (
                      <div className="font-medium text-foreground">
                        <span className="truncate block">
                          {name}
                          <span className="font-normal text-muted-foreground text-xs">
                            {variant}
                          </span>
                        </span>
                      </div>
                    )}

                    {/* Categories as a quiet line, not a row of pills. */}
                    <div className="mt-0.5 truncate text-xs text-muted-foreground">
                      {cats.length ? cats.join(" · ") : "—"}
                    </div>
                  </div>
                </div>

                {/* RIGHT: quantity */}
                <div className="text-right text-sm tabular-nums">
                  <span className="font-medium">{r.quantity ?? 0}</span>
                  <span className="text-muted-foreground"> sold</span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </AnalyticsPanel>
  );
}
