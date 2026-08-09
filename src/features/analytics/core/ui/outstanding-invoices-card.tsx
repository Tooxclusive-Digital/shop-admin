"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bar, BarChart, XAxis, YAxis } from "recharts";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/shared/ui/card";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/shared/ui/chart";
import { useFormatMoney } from "@/shared/utils/format-money";
import type { InvoiceStatusBucket } from "../hooks/use-commerce-overview";

const chartConfig = {
  count: { label: "Invoices" },
  issued: { label: "Issued", color: "#fdab3d" },
  partially_paid: { label: "Partially paid", color: "#0050a3" },
  paid: { label: "Paid", color: "#00c875" },
} satisfies ChartConfig;

const HREF_BY_KEY: Record<string, string> = {
  issued: "/sales/invoices?status=issued",
  partially_paid: "/sales/invoices?status=partially_paid",
  paid: "/sales/invoices?status=paid",
};

const LEGEND_META: Record<string, { label: string; color: string }> = {
  issued: { label: "Issued", color: "#fdab3d" },
  partially_paid: { label: "Partially paid", color: "#0050a3" },
  paid: { label: "Paid", color: "#00c875" },
};

function legendLabel(key: string) {
  return LEGEND_META[key]?.label ?? key;
}

function legendColor(key: string) {
  return LEGEND_META[key]?.color ?? "#999";
}

export function InvoicesStatusChart({
  unpaid,
  byStatus,
  isLoading,
}: {
  unpaid?: InvoiceStatusBucket;
  byStatus?: Record<string, InvoiceStatusBucket>;
  isLoading?: boolean;
}) {
  const router = useRouter();
  const { compact } = useFormatMoney();

  if (isLoading) {
    return (
      <div className="h-[260px] w-full animate-pulse rounded-xl border bg-card" />
    );
  }

  const chartData = [
    {
      key: "paid",
      count: byStatus?.paid?.count ?? 0,
      fill: "var(--color-paid)",
    },
    {
      key: "issued",
      count: byStatus?.issued?.count ?? 0,
      fill: "var(--color-issued)",
    },
    {
      key: "partially_paid",
      count: byStatus?.partially_paid?.count ?? 0,
      fill: "var(--color-partially_paid)",
    },
  ];

  const totalOutstanding = unpaid?.outstandingBalanceMinor ?? 0;
  const hasData = chartData.some((d) => d.count > 0);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Invoices</CardTitle>
        <CardDescription>
          {compact(totalOutstanding / 100)} owed to you
        </CardDescription>
      </CardHeader>
      <CardContent>
        {hasData ? (
          <>
            <ChartContainer config={chartConfig} className="h-[140px] w-full">
              <BarChart
                accessibilityLayer
                data={chartData}
                layout="vertical"
                margin={{ left: 0 }}
                onClick={(state) => {
                  const key = state?.activePayload?.[0]?.payload?.key;
                  if (key && HREF_BY_KEY[key]) router.push(HREF_BY_KEY[key]);
                }}
              >
                <YAxis dataKey="key" type="category" hide />
                <XAxis dataKey="count" type="number" hide />
                <ChartTooltip
                  cursor={false}
                  content={<ChartTooltipContent hideLabel />}
                />
                <Bar dataKey="count" radius={5} className="cursor-pointer" />
              </BarChart>
            </ChartContainer>

            <div className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5">
              {chartData.map((d) => (
                <Link
                  key={d.key}
                  href={HREF_BY_KEY[d.key]}
                  className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground"
                >
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: legendColor(d.key) }}
                  />
                  {legendLabel(d.key)}
                </Link>
              ))}
            </div>
          </>
        ) : (
          <div className="flex h-[180px] flex-col items-center justify-center gap-1 text-center">
            <div className="text-sm font-semibold">All invoices settled</div>
            <p className="text-xs text-muted-foreground">
              Nothing outstanding right now.
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
