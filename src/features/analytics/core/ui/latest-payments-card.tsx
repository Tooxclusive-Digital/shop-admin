// src/features/analytics/commerce/ui/latest-payments-card.tsx
"use client";

import { Skeleton } from "@/shared/ui/skeleton";
import { AnalyticsPanel, PanelEmpty } from "./analytics-panel";
import { Badge } from "@/shared/ui/badge";
import { useFormatMoney } from "@/shared/utils/format-money";

type PaymentRow = {
  id: string;
  method?: string | null;
  status: string;
  amountMinor?: number | null;
  currency?: string | null;
  confirmedAt?: string | null;
};

/** "bank_transfer" → "Bank transfer". */
function humanize(value: string) {
  const s = value.replace(/_/g, " ").toLowerCase();
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function StatusBadge({ status }: { status: string }) {
  if (status === "confirmed") return <Badge variant="success">Confirmed</Badge>;
  if (status === "paid") return <Badge>Paid</Badge>;
  if (status === "pending") return <Badge variant="secondary">Pending</Badge>;
  if (status === "failed") return <Badge variant="destructive">Failed</Badge>;
  return <Badge variant="outline">{humanize(status)}</Badge>;
}

export function LatestPaymentsCard({
  rows,
  isLoading,
}: {
  rows: PaymentRow[] | null | undefined;
  isLoading?: boolean;
}) {
  const { money } = useFormatMoney();

  const data = rows ?? [];

  return (
    <AnalyticsPanel
      title="Latest payments"
      action={{ href: "/sales/payments-received" }}
      flush
      className="h-full"
    >
      {isLoading ? (
        <div className="p-5">
          <Skeleton className="h-64 w-full rounded-lg" />
        </div>
      ) : !data.length ? (
        <PanelEmpty>No payments in this period yet.</PanelEmpty>
      ) : (
        <div className="divide-y">
          {data.map((p) => (
            <div
              key={p.id}
              className="flex items-center justify-between gap-4 px-5 py-3"
            >
              {/* Left */}
              <div className="min-w-0">
                <div className="gap-2">
                  <div className="mb-1 text-sm font-medium">
                    {p.method ? humanize(p.method) : "—"}
                  </div>
                  <StatusBadge status={p.status} />
                </div>
              </div>

              {/* Right */}
              <div className="shrink-0 text-right">
                <div className="text-sm font-semibold">
                  {money((p.amountMinor ?? 0) / 100, p.currency)}
                </div>
                <div className="text-xs text-muted-foreground">
                  {p.confirmedAt
                    ? new Date(p.confirmedAt).toLocaleString()
                    : "—"}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </AnalyticsPanel>
  );
}
