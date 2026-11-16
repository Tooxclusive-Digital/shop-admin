"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { useSession } from "next-auth/react";
import { useQueryClient } from "@tanstack/react-query";
import { Skeleton } from "@/shared/ui/skeleton";
import { MoneyFigure } from "@/shared/ui/money-figure";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { useFormatMoney } from "@/shared/utils/format-money";
import { cn } from "@/lib/utils";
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

/**
 * The journey left to right, each step its own colour: the funnel's
 * order reads from the bar's left to right, and the colours tell the
 * steps apart, ending on green for a sale.
 */
const STAGES: { key: LiveStage; label: string; tint: string }[] = [
  { key: "browsing", label: "Browsing", tint: "bg-sky-400" },
  { key: "cart", label: "With a cart", tint: "bg-amber-500" },
  { key: "checkingOut", label: "Checking out", tint: "bg-violet-500" },
  { key: "purchased", label: "Just bought", tint: "bg-emerald-500" },
];

/**
 * Width of the column of cards floating over the map on a wide screen:
 * 42% of the frame, between 440 and 600 px, so the cards have room and
 * the map keeps at least half the frame.
 */
const columnWidth = (frame: number) =>
  Math.round(Math.min(600, Math.max(440, frame * 0.42)));
/** The column's distance from the frame's left edge. */
const COLUMN_GAP_PX = 16;

function timeAgo(iso: string, now: number) {
  const s = Math.max(0, Math.round((now - new Date(iso).getTime()) / 1000));
  if (s < 60) return "just now";
  return `${Math.round(s / 60)} min ago`;
}

/** "bath-towel" → "Bath towel", for add-to-cart rows without a title. */
function fromSlug(slug: string) {
  const words = slug.replace(/[-_]+/g, " ").trim();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/** "Waffle Robe | Ivory Lane" → "Waffle Robe": the page title without
 * the store's name after it. */
function productName(title: string) {
  return title.split(/\s[|–—]\s/)[0].trim();
}

function activityLine(a: LiveView["activity"][number]) {
  if (a.event === "purchase") return "Placed an order";
  if (a.event === "begin_checkout") return "Started checkout";
  // The product page's own title reads better than its web address
  // ("…duvet-2" → "Duvet 2"); the address is the fallback.
  const what =
    (a.title && productName(a.title)) ||
    (a.product ? fromSlug(a.product) : "an item");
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

/** One card floating over the map. */
function Card({
  title,
  children,
  className,
  accent,
}: {
  title?: string;
  children: React.ReactNode;
  className?: string;
  /** A colour for the card's top edge, e.g. its figure's chart colour. */
  accent?: string;
}) {
  return (
    <section
      className={cn(
        "rounded-xl border bg-background/95 p-4 shadow-sm backdrop-blur",
        accent && "border-t-[3px]",
        className,
      )}
      style={accent ? { borderTopColor: accent } : undefined}
    >
      {title && (
        <h3 className="mb-3 text-sm font-semibold text-foreground">{title}</h3>
      )}
      {children}
    </section>
  );
}

function StatCard({
  label,
  value,
  money,
  loading,
  accent,
}: {
  label: string;
  value: string;
  money?: boolean;
  loading?: boolean;
  /** The figure's colour, the same as its trend line on Home. */
  accent?: string;
}) {
  return (
    <Card accent={accent}>
      <div className="text-[13px] text-muted-foreground">{label}</div>
      {loading ? (
        <Skeleton className="mt-2 h-6 w-16" />
      ) : (
        <div
          className="mt-1 truncate text-xl font-semibold tracking-tight tabular-nums"
          title={value}
        >
          {money ? <MoneyFigure value={value} /> : value}
        </div>
      )}
    </Card>
  );
}

function BehaviourCard({ data }: { data?: LiveView }) {
  const total = data?.visitors ?? 0;
  return (
    <Card title="Customer behaviour">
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
      <dl className="mt-3 grid grid-cols-2 gap-x-6 gap-y-2.5">
        {STAGES.map((s) => (
          <div key={s.key} className="flex items-center gap-2">
            <span className={cn("size-2.5 shrink-0 rounded-sm", s.tint)} />
            <dt className="text-[13px] text-muted-foreground">{s.label}</dt>
            <dd className="ml-auto text-sm font-semibold tabular-nums">
              {data ? count(data.stages[s.key]) : "—"}
            </dd>
          </div>
        ))}
      </dl>
    </Card>
  );
}

/** The map's places as a list: easier to read than dots. */
function LocationsCard({ data }: { data?: LiveView }) {
  const locations = data?.locations ?? [];
  const placed = locations.reduce((n, l) => n + l.visitors, 0);
  const unplaced = Math.max(0, (data?.visitors ?? 0) - placed);

  return (
    <Card title="Top locations">
      {!data ? (
        <Skeleton className="h-24 w-full rounded-lg" />
      ) : !locations.length ? (
        <p className="text-sm text-muted-foreground">
          {data.visitors
            ? "Locations show for visitors who arrive from now on."
            : "Nobody is on your website right now."}
        </p>
      ) : (
        <ul className="divide-y">
          {locations.slice(0, 8).map((l) => (
            <li
              key={`${l.country}-${l.city}`}
              className="flex items-center justify-between gap-4 py-2"
            >
              <span className="min-w-0 truncate text-sm">{placeName(l)}</span>
              <span className="shrink-0 text-sm font-semibold tabular-nums">
                {count(l.visitors)}
              </span>
            </li>
          ))}
          {unplaced > 0 && (
            <li className="flex items-center justify-between gap-4 py-2 text-muted-foreground">
              <span className="text-sm">Location unknown</span>
              <span className="text-sm tabular-nums">{count(unplaced)}</span>
            </li>
          )}
        </ul>
      )}
    </Card>
  );
}

function PagesCard({ data }: { data?: LiveView }) {
  return (
    <Card title="Pages being viewed">
      {!data ? (
        <Skeleton className="h-24 w-full rounded-lg" />
      ) : !data.pages.length ? (
        <p className="text-sm text-muted-foreground">
          Nobody is on your website right now.
        </p>
      ) : (
        <ul className="divide-y">
          {data.pages.map((p) => (
            <li
              key={p.path}
              className="flex items-center justify-between gap-4 py-2"
            >
              <div className="min-w-0">
                <div className="truncate text-sm">
                  {p.title || pageLabelFromPath(p.path)}
                </div>
                <div
                  className="truncate text-xs text-muted-foreground"
                  title={p.path}
                >
                  {displayPath(p.path)}
                </div>
              </div>
              <span className="shrink-0 text-sm font-semibold tabular-nums">
                {count(p.visitors)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

function ActivityCard({ data }: { data?: LiveView }) {
  // Ages are measured from the server's reading, so they move with it.
  const asOf = data ? new Date(data.asOf).getTime() : 0;
  return (
    <Card title="Latest activity">
      {!data ? (
        <Skeleton className="h-24 w-full rounded-lg" />
      ) : !data.activity.length ? (
        <p className="text-sm text-muted-foreground">
          No carts, checkouts or orders in the last 30 minutes.
        </p>
      ) : (
        <ul className="divide-y">
          {data.activity.map((a, i) => (
            <li
              key={`${a.at}-${i}`}
              className="flex items-center justify-between gap-4 py-2"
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
    </Card>
  );
}

/** The container's size in pixels, following it as it changes. */
function useSize<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setSize({ width: Math.round(width), height: Math.round(height) });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return { ref, ...size };
}

/** True once the screen is wide enough for the map behind the cards. */
function useWide() {
  const [wide, setWide] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const on = () => setWide(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return wide;
}

/**
 * The map filling its box, with the World / Nigeria switch at top right
 * and the location credit at bottom left of the open area. Behind the
 * cards on a wide screen (insetLeft keeps the map's focus clear of them);
 * its own block below the cards on a phone.
 */
function MapLayer({
  data,
  insetLeft,
  className,
}: {
  data?: LiveView;
  insetLeft: number;
  className?: string;
}) {
  const [view, setView] = useState<MapView>("world");
  const { ref, width, height } = useSize<HTMLDivElement>();
  const locations = data?.locations ?? [];
  const abroad = locations
    .filter((l) => l.country !== "NG")
    .reduce((n, l) => n + l.visitors, 0);

  return (
    <div ref={ref} className={cn("relative overflow-hidden", className)}>
      {width > 0 && height > 0 && (
        <LiveMap
          // A fresh map (unzoomed, centred) for each view.
          key={view}
          locations={locations}
          view={view}
          width={width}
          height={height}
          insetLeft={insetLeft}
        />
      )}
      <div className="absolute right-4 top-4">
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
      <p
        className="pointer-events-auto absolute bottom-3 text-xs text-muted-foreground"
        style={{ left: insetLeft + 16 }}
      >
        Approximate locations.{" "}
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
  );
}

/**
 * Live view: who is on the website right now, what stage they're at,
 * where they are, and today's sales so far.
 *
 * Wide screens: one frame the height of the window, the map filling it
 * (drag to move, scroll to zoom) and a column of separate cards floating
 * over its left side, like Shopify's Live View. Phones: the cards, then
 * the map in its own block. Refreshes on its own every LIVE_REFRESH_MS
 * while the tab is visible.
 */
export function LiveViewClient() {
  const { data: session } = useSession();
  const { activeStoreId } = useStoreScope();
  const queryClient = useQueryClient();
  const { money } = useFormatMoney();
  const wide = useWide();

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
  const s = sales.data;
  const { ref: frameRef, width: frameWidth } = useSize<HTMLDivElement>();
  const column = columnWidth(frameWidth);

  return (
    <div
      ref={frameRef}
      className="relative lg:h-[calc(100dvh-90px)] lg:overflow-hidden lg:rounded-xl lg:border lg:bg-muted/30"
    >
      {wide && (
        <MapLayer
          data={data}
          insetLeft={column + COLUMN_GAP_PX}
          className="absolute inset-0"
        />
      )}

      {/* The column itself is see-through and lets the map take drags
          between cards; only the cards catch the pointer. */}
      <div
        className="relative space-y-3 lg:pointer-events-none lg:absolute lg:bottom-4 lg:top-4 lg:overflow-y-auto scrollbar-none lg:[&>*]:pointer-events-auto"
        style={wide ? { left: COLUMN_GAP_PX, width: column } : undefined}
      >
        <div className="flex items-center gap-3 pb-1">
          <Link
            href="/analytics"
            aria-label="Back to Analytics"
            className="flex size-8 items-center justify-center rounded-full border bg-background/95 text-muted-foreground shadow-sm hover:text-foreground"
          >
            <ArrowLeft className="size-4" />
          </Link>
          <h1 className="text-lg font-semibold text-foreground">Live view</h1>
          <LiveDot />
        </div>

        <div data-tour="live-today" className="grid grid-cols-2 gap-3">
          <StatCard
            accent="var(--chart-4)"
            label="Visitors right now"
            value={count(data?.visitors ?? 0)}
            loading={live.isLoading}
          />
          <StatCard
            accent="var(--chart-1)"
            label="Sales today"
            value={s ? money(s.totalSalesMinor, s.currency) : "—"}
            money={!!s}
            loading={sales.isLoading}
          />
          <StatCard
            accent="var(--chart-2)"
            label="Orders today"
            value={s ? count(s.totalOrders) : "—"}
            loading={sales.isLoading}
          />
          <StatCard
            accent="var(--channel-online)"
            label="Website visits today"
            value={s ? count(s.webVisits) : "—"}
            loading={sales.isLoading}
          />
        </div>

        <BehaviourCard data={data} />
        <LocationsCard data={data} />
        <PagesCard data={data} />
        <ActivityCard data={data} />

        <p className="px-1 text-xs text-muted-foreground">
          Updates every {LIVE_REFRESH_MS / 1000} seconds. Visitors count while
          they&apos;re active on your website, up to {data?.windowMinutes ?? 5}{" "}
          minutes since their last page.
        </p>
      </div>

      {!wide && (
        <MapLayer
          data={data}
          insetLeft={0}
          className="mt-6 h-[60vh] rounded-xl border bg-muted/30"
        />
      )}
    </div>
  );
}
