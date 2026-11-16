// src/features/analytics/commerce/ui/latest-payments-card.tsx
"use client";

import { Wallet } from "lucide-react";
import { paymentMethodTone } from "@/features/billing/payments/config/payment-method-tone";
import { Skeleton } from "@/shared/ui/skeleton";
import { AnalyticsPanel, PanelEmpty } from "./analytics-panel";
import { useFormatMoney } from "@/shared/utils/format-money";
import { paymentMethodLabel } from "@/features/billing/payments/config/payment-method-label";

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

function MethodIcon({ method }: { method?: string | null }) {
  const { Icon, className } = paymentMethodTone(method);
  return <Icon aria-hidden className={`size-4 shrink-0 ${className}`} />;
}

// Status as plain text beside the method, not a pill: nearly every row
// is "Confirmed", so only the exceptions get colour.
function StatusBadge({ status }: { status: string }) {
  const label = status === "paid" ? "Paid" : humanize(status);
  const tone =
    status === "failed"
      ? "text-rose-600"
      : status === "pending"
        ? "text-amber-600"
        : "text-muted-foreground";
  return <span className={`text-xs ${tone}`}>{label}</span>;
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
      className="h-full"
    >
      {isLoading ? (
        <div className="py-2">
          <Skeleton className="h-64 w-full rounded-lg" />
        </div>
      ) : !data.length ? (
        <PanelEmpty icon={<Wallet />}>
          No payments in this period yet.
        </PanelEmpty>
      ) : (
        <div className="divide-y">
          {data.map((p) => (
            <div
              key={p.id}
              className="flex items-center justify-between gap-4 py-3"
            >
              {/* Left */}
              <div className="min-w-0">
                <div className="gap-2">
                  <div className="mb-1 flex items-center gap-2 text-sm font-medium">
                    <MethodIcon method={p.method} />
                    {paymentMethodLabel(p.method)}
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
