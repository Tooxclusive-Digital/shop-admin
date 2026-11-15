"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { useQueryClient } from "@tanstack/react-query";
import PageHeader from "@/shared/ui/page-header";
import { BackButton } from "@/shared/ui/back-button";
import { Skeleton } from "@/shared/ui/skeleton";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { useFormatMoney } from "@/shared/utils/format-money";
import { cn } from "@/lib/utils";
import { MetricStrip } from "@/features/analytics/core/ui/metric-strip";
import { AnalyticsPanel } from "@/features/analytics/core/ui/analytics-panel";
import { usePresetRange } from "@/features/analytics/core/hooks/use-preset-range";
import { useCommerceCards } from "@/features/analytics/overview/hooks/use-commerce-overview";
import {
  displayPath,
  pageLabelFromPath,
} from "@/features/analytics/core/libs/page-label";
import {
  LIVE_REFRESH_MS,
  type LiveStage,
  type LiveView,
  useLiveView,
} from "../hooks/use-live-view";
import { LiveMap, placeName, type MapView } from "./live-map";
import { FilterChips } from "@/shared/ui/filter-chips";

const count = (n: number) => new Intl.NumberFormat().format(n);

/** The journey left to right, each a deeper tint of one colour. */
const STAGES: { key: LiveStage; label: string; tint: string }[] = [
  { key: "browsing", label: "Browsing", tint: "bg-primary/20" },
  { key: "cart", label: "With a cart", tint: "bg-primary/45" },
  { key: "checkingOut", label: "Checking out", tint: "bg-primary/70" },
  { key: "purchased", label: "Just bought", tint: "bg-primary" },
];

function timeAgo(iso: string, now: number) {
  const s = Math.max(0, Math.round((now - new Date(iso).getTime()) / 1000));
  if (s < 60) return "just now";
  const m = Math.round(s / 60);
  return `${m} min ago`;
}

/** "bath-towel" → "Bath towel", for add-to-cart rows without a title. */
function fromSlug(slug: string) {
  const words = slug.replace(/[-_]+/g, " ").trim();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

function activityLine(a: LiveView["activity"][number]) {
  if (a.event === "purchase") return "Placed an order";
  if (a.event === "begin_checkout") return "Started checkout";
  const what = a.product ? fromSlug(a.product) : a.title || "an item";
  return `Added ${what} to cart`;
}

/** A small pulsing dot: the page is live. Still for reduced motion. */
function LiveDot() {
  return (
    <span className="relative flex size-2.5" aria-hidden="true">
      <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-500 opacity-60 motion-reduce:animate-none" />
      <span className="relative inline-flex size-2.5 rounded-full bg-emerald-500" />
    </span>
  );
}

function StageBar({ data }: { data?: LiveView }) {
  const total = data?.visitors ?? 0;
  return (
    <section className="space-y-3">
      <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-muted">
        {total > 0 &&
          STAGES.map((s) => {
            const n = data!.stages[s.key];
            if (!n) return null;
            return (
              <div
                key={s.key}
                className={cn("h-full transition-[width] duration-500", s.tint)}
                style={{ width: `${(n / total) * 100}%` }}
              />
            );
          })}
      </div>
      <dl className="grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-4">
        {STAGES.map((s) => (
          <div key={s.key} className="flex items-center gap-2">
            <span className={cn("size-2.5 shrink-0 rounded-sm", s.tint)} />
            <dt className="text-[13px] text-muted-foreground">{s.label}</dt>
            <dd className="ml-auto text-sm font-semibold tabular-nums sm:ml-1">
              {data ? count(data.stages[s.key]) : "—"}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

/**
 * Where live visitors are: the map (world, or zoomed to Nigeria) and the
 * same places as a list, which is easier to read than dots.
 */
function LocationsSection({ data }: { data?: LiveView }) {
  const [view, setView] = useState<MapView>("world");
  const locations = data?.locations ?? [];
  const placed = locations.reduce((n, l) => n + l.visitors, 0);
  const unplaced = Math.max(0, (data?.visitors ?? 0) - placed);
  const abroad = locations
    .filter((l) => l.country !== "NG")
    .reduce((n, l) => n + l.visitors, 0);

  return (
    <section className="grid gap-8 lg:grid-cols-3">
      {/* Same top rule and heading spacing as AnalyticsPanel beside it. */}
      <div className="space-y-3 border-t pt-4 lg:col-span-2">
        <div className="flex items-center justify-between gap-4">
          <h3 className="text-base font-semibold text-foreground">
            Where visitors are
          </h3>
          <FilterChips<MapView>
            value={view}
            onChange={setView}
            chips={[
              { value: "world", label: "World" },
              { value: "nigeria", label: "Nigeria" },
            ]}
            compact
          />
        </div>
        <LiveMap locations={locations} view={view} />
        <p className="text-xs text-muted-foreground">
          Approximate locations from each visitor&apos;s connection.{" "}
          {view === "nigeria" && abroad > 0 && (
            <>
              {count(abroad)} {abroad === 1 ? "visitor" : "visitors"} outside
              Nigeria.{" "}
            </>
          )}
          IP data by{" "}
          <a
            href="https://db-ip.com"
            target="_blank"
            rel="noreferrer"
            className="underline underline-offset-2"
          >
            DB-IP
          </a>
          .
        </p>
      </div>

      <AnalyticsPanel title="Top locations">
        {!data ? (
          <Skeleton className="h-32 w-full rounded-lg" />
        ) : !locations.length ? (
          <p className="py-6 text-sm text-muted-foreground">
            {data.visitors
              ? "Locations show for visitors who arrive from now on."
              : "Nobody is on your website right now."}
          </p>
        ) : (
          <ul className="divide-y">
            {locations.slice(0, 8).map((l) => (
              <li
                key={`${l.country}-${l.city}`}
                className="flex items-center justify-between gap-4 py-3"
              >
                <span className="min-w-0 truncate text-sm">{placeName(l)}</span>
                <span className="shrink-0 text-sm font-semibold tabular-nums">
                  {count(l.visitors)}
                </span>
              </li>
            ))}
            {unplaced > 0 && (
              <li className="flex items-center justify-between gap-4 py-3 text-muted-foreground">
                <span className="text-sm">Location unknown</span>
                <span className="text-sm tabular-nums">{count(unplaced)}</span>
              </li>
            )}
          </ul>
        )}
      </AnalyticsPanel>
    </section>
  );
}

/**
 * Live view: who is on the website right now, what stage they're at,
 * where they are, and today's sales so far. Refreshes on its own every
 * LIVE_REFRESH_MS while the tab is visible.
 */
export function LiveViewClient() {
  const { data: session } = useSession();
  const { activeStoreId } = useStoreScope();
  const queryClient = useQueryClient();
  const { money } = useFormatMoney();

  const live = useLiveView(activeStoreId ?? null, session ?? null);
  const today = usePresetRange("today");
  const sales = useCommerceCards(
    { from: today.from, to: today.to, storeId: activeStoreId },
    session,
  );

  // Today's sales move more slowly than visitors: refresh once a minute.
  useEffect(() => {
    const id = setInterval(() => {
      void queryClient.invalidateQueries({
        queryKey: ["analytics-commerce-cards"],
      });
    }, 60_000);
    return () => clearInterval(id);
  }, [queryClient]);

  const data = live.data;
  // Ages are measured from the server's reading, so they move with it.
  const asOf = data ? new Date(data.asOf).getTime() : 0;
  const s = sales.data;

  return (
    <div className="space-y-8">
      <BackButton href="/analytics" label="Back to Analytics" />
      <PageHeader title="Live view" titleAddon={<LiveDot />} />

      <MetricStrip
        isLoading={live.isLoading}
        lead={{
          label: "Visitors right now",
          value: count(data?.visitors ?? 0),
        }}
        metrics={[
          {
            label: "Sales today",
            value: s ? money(s.totalSalesMinor, s.currency) : "—",
            money: true,
            empty: !s,
          },
          {
            label: "Orders today",
            value: count(s?.totalOrders ?? 0),
            empty: !s,
          },
          {
            label: "Website visits today",
            value: count(s?.webVisits ?? 0),
            empty: !s,
          },
        ]}
      />

      <StageBar data={data} />

      <LocationsSection data={data} />

      <div className="grid gap-8 md:grid-cols-2">
        <AnalyticsPanel title="Pages being viewed">
          {live.isLoading ? (
            <Skeleton className="h-32 w-full rounded-lg" />
          ) : !data?.pages.length ? (
            <p className="py-6 text-sm text-muted-foreground">
              Nobody is on your website right now.
            </p>
          ) : (
            <div className="divide-y">
              {data.pages.map((p) => (
                <div
                  key={p.path}
                  className="flex items-center justify-between gap-4 py-3"
                >
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium">
                      {p.title || pageLabelFromPath(p.path)}
                    </div>
                    <div
                      className="truncate text-xs text-muted-foreground"
                      title={p.path}
                    >
                      {displayPath(p.path)}
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <div className="text-sm font-semibold tabular-nums">
                      {count(p.visitors)}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {p.visitors === 1 ? "visitor" : "visitors"}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </AnalyticsPanel>

        <AnalyticsPanel title="Latest activity">
          {live.isLoading ? (
            <Skeleton className="h-32 w-full rounded-lg" />
          ) : !data?.activity.length ? (
            <p className="py-6 text-sm text-muted-foreground">
              No carts, checkouts or orders in the last 30 minutes.
            </p>
          ) : (
            <ul className="divide-y">
              {data.activity.map((a, i) => (
                <li
                  key={`${a.at}-${i}`}
                  className="flex items-center justify-between gap-4 py-3"
                >
                  <span className="min-w-0 truncate text-sm">
                    {activityLine(a)}
                  </span>
                  <time
                    dateTime={a.at}
                    className="shrink-0 text-xs text-muted-foreground"
                  >
                    {timeAgo(a.at, asOf)}
                  </time>
                </li>
              ))}
            </ul>
          )}
        </AnalyticsPanel>
      </div>

      <p className="text-xs text-muted-foreground">
        Updates every {LIVE_REFRESH_MS / 1000} seconds. Visitors count while
        they&apos;re active on your website, up to {data?.windowMinutes ?? 5}{" "}
        minutes since their last page.
      </p>
    </div>
  );
}
