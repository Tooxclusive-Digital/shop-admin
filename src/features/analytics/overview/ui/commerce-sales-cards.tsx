/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { ShoppingCart, UserPlus, Users, Target } from "lucide-react";

import { useCommerceCards } from "../hooks/use-commerce-overview";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { useFormatMoney } from "@/shared/utils/format-money";
import { TrendBadge } from "@/shared/ui/trend-badge";
import { usePersistedState } from "@/shared/hooks/use-persisted-state";
import { Preset, usePresetRange } from "../../core/hooks/use-preset-range";

function fmtInt(n: number) {
  return new Intl.NumberFormat().format(Math.round(n));
}

function Stat({
  label,
  value,
  icon,
  cardBg,
  deltaPct,
  invertDeltaGood,
}: {
  label: string;
  value: string;
  icon: React.ReactNode;

  iconBg: string; // kept for API compatibility (you weren't applying it yet)
  cardBg?: string;

  deltaPct: number | null;
  invertDeltaGood?: boolean;
}) {
  return (
    <div className={`rounded-xl p-6 ${cardBg ?? "bg-background"}`}>
      <div className="flex items-center gap-2">
        <div className="flex items-center justify-center rounded-full">
          <div className="text-foreground font-bold">{icon}</div>
        </div>
        <div className="text-sm font-semibold text-muted-foreground">
          {label}
        </div>
      </div>

      <div className="mt-4 flex items-center gap-3">
        <div className="text-lg font-bold">{value}</div>
        <TrendBadge pct={deltaPct} invertGood={invertDeltaGood} size="sm" />
      </div>
    </div>
  );
}

export function CommerceSalesCards({
  session,
  activeStoreId,
  range: externalRange,
  hasRangeSelector = true,
}: {
  session: any;
  activeStoreId: string | null;
  range?: { from: string; to: string };
  hasRangeSelector?: boolean;
}) {
  const [preset, setPreset] = usePersistedState<Preset>(
    "analytics:preset",
    "today",
  );

  const presetRange = usePresetRange(preset);
  const { money } = useFormatMoney();

  // ✅ If parent passes a range, use it. Otherwise use preset range.
  const range = externalRange ?? presetRange;

  const cards = useCommerceCards({ ...range, storeId: activeStoreId }, session);
  const d = cards.data;

  return (
    <div className="space-y-4">
      {hasRangeSelector && !externalRange ? (
        <div className="flex items-center justify-end gap-3">
          <Select value={preset} onValueChange={(v) => setPreset(v as Preset)}>
            <SelectTrigger className="h-8 w-[150px]">
              <SelectValue placeholder="Date range" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="today">Today</SelectItem>
              <SelectItem value="7d">Last 7 days</SelectItem>
              <SelectItem value="30d">Last 30 days</SelectItem>
            </SelectContent>
          </Select>
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat
          label="Total sales"
          value={
            cards.isLoading
              ? ""
              : money(d?.totalSalesMinor, d?.currency)
          }
          icon={<Target className="h-4 w-4" />}
          iconBg="bg-indigo-600"
          cardBg="bg-indigo-50"
          deltaPct={d?.deltas?.totalSalesMinor?.changePct ?? null}
        />

        <Stat
          label="Total orders"
          value={cards.isLoading ? "" : fmtInt(d?.totalOrders ?? 0)}
          icon={<ShoppingCart className="h-4 w-4" />}
          iconBg="bg-violet-600"
          cardBg="bg-violet-50"
          deltaPct={d?.deltas?.totalOrders?.changePct ?? null}
        />

        <Stat
          label="New customers"
          value={cards.isLoading ? "" : fmtInt(d?.newCustomers ?? 0)}
          icon={<UserPlus className="h-4 w-4" />}
          iconBg="bg-purple-600"
          cardBg="bg-purple-50"
          deltaPct={d?.deltas?.newCustomers?.changePct ?? null}
        />

        <Stat
          label="Web visits"
          value={cards.isLoading ? "" : fmtInt(d?.webVisits ?? 0)}
          icon={<Users className="h-4 w-4" />}
          iconBg="bg-indigo-500"
          cardBg="bg-indigo-100"
          deltaPct={d?.deltas?.webVisits?.changePct ?? null}
        />
      </div>
    </div>
  );
}
