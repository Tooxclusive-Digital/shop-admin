"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Minus, Plus } from "lucide-react";
import { geoEqualEarth, geoMercator, geoPath } from "d3-geo";
import { feature } from "topojson-client";
import type { Feature, FeatureCollection, Geometry } from "geojson";
import type { Topology, GeometryCollection } from "topojson-specification";
import worldTopo from "world-atlas/countries-110m.json";
// Nigeria and its neighbours, cut from world-atlas's 50m outlines (Natural
// Earth, public domain): sharper than the world file at this zoom, and a
// fraction of the 50m file's size.
import nigeriaRegion from "../data/nigeria-region.json";
import { cn } from "@/lib/utils";
import type { LiveView } from "../hooks/use-live-view";

export type MapView = "world" | "nigeria";

type Location = LiveView["locations"][number];

const NIGERIA = "566";
const ANTARCTICA = "010";

const world = feature(
  worldTopo as unknown as Topology,
  (worldTopo as unknown as Topology).objects.countries as GeometryCollection,
) as unknown as FeatureCollection<Geometry, { name: string }>;

const region = nigeriaRegion as unknown as FeatureCollection<
  Geometry,
  { name: string }
>;

const countryName = (() => {
  try {
    const names = new Intl.DisplayNames(["en"], { type: "region" });
    return (code: string) => names.of(code) ?? code;
  } catch {
    return (code: string) => code;
  }
})();

export function placeName(l: Location) {
  const country = countryName(l.country);
  return l.city ? `${l.city}, ${country}` : country;
}

/** Dot size grows with visitors, but slowly: one city can't swamp the map. */
const radius = (visitors: number, view: MapView) =>
  Math.min(
    view === "world" ? 14 : 20,
    (view === "world" ? 3 : 5) + Math.sqrt(visitors) * 2.5,
  );

/** Nigeria's centre, where the world view is centred. */
const NIGERIA_CENTRE: [number, number] = [8.7, 9.1];

/**
 * Where live visitors are: a dot per city, larger with more visitors, on a
 * world map or zoomed to Nigeria (where most merchants' visitors are, and
 * which is one blob at world scale). Drawn from outline data: no map
 * service, no API key. Colours come from the theme, so it reads in light
 * and dark mode.
 *
 * Sized in pixels to fill its container (the Live view's background).
 * `insetLeft` is the room taken by the details panel floating over the
 * map: the world view centres Nigeria in the open space to its right, and
 * the Nigeria view fits Nigeria there.
 */
export function LiveMap({
  locations,
  view,
  width,
  height,
  insetLeft = 0,
  decorative = false,
  className,
}: {
  locations: Location[];
  view: MapView;
  width: number;
  height: number;
  insetLeft?: number;
  /** A backdrop (Home): no dragging, zooming or buttons, hidden from
   * screen readers (the figures beside it carry the information). */
  decorative?: boolean;
  className?: string;
}) {
  const W = Math.max(1, width);
  const H = Math.max(1, height);
  const openLeft = Math.min(insetLeft, W * 0.6);

  const worldShapes = useMemo(
    () => world.features.filter((f) => f.id !== ANTARCTICA),
    [],
  );

  const { shapes, project } = useMemo(() => {
    if (view === "nigeria") {
      const nigeria = region.features.find((f) => f.id === NIGERIA)!;
      const projection = geoMercator().fitExtent(
        [
          [openLeft + 48, 48],
          [W - 48, H - 48],
        ],
        nigeria as Feature,
      );
      // The world's 110m outlines underneath, the sharper 50m cut of
      // Nigeria and its neighbours on top.
      return {
        shapes: [...worldShapes, ...region.features],
        project: projection,
      };
    }
    // Zoomed in, like a map rather than a poster: the world is wider than
    // the frame, centred on Nigeria in the open space beside the panel.
    const projection = geoEqualEarth().fitWidth(Math.max(W, H * 2) * 1.35, {
      type: "FeatureCollection",
      features: worldShapes,
    } as FeatureCollection);
    const at = projection(NIGERIA_CENTRE)!;
    const [tx, ty] = projection.translate();
    const cx = openLeft + (W - openLeft) / 2;
    projection.translate([tx + (cx - at[0]), ty + (H * 0.52 - at[1])]);
    return { shapes: worldShapes, project: projection };
  }, [view, W, H, openLeft, worldShapes]);

  const path = useMemo(() => geoPath(project), [project]);

  // Pan and zoom, on top of the projection: drag to move, scroll (or pinch
  // on a trackpad) to zoom around the pointer, or the +/- buttons. Shapes
  // scale with the zoom; dots and labels keep their size. The parent keys
  // this component by view, so switching World/Nigeria starts fresh.
  const [t, setT] = useState({ k: 1, x: 0, y: 0 });
  const maxK = view === "world" ? 12 : 8;
  const svgRef = useRef<SVGSVGElement>(null);
  const drag = useRef<{ id: number; x: number; y: number } | null>(null);

  const zoomAt = (px: number, py: number, factor: number) =>
    setT((c) => {
      const k = Math.min(maxK, Math.max(1, c.k * factor));
      const f = k / c.k;
      return { k, x: px - (px - c.x) * f, y: py - (py - c.y) * f };
    });

  // Wheel needs a non-passive listener so the page doesn't scroll too.
  useEffect(() => {
    const el = svgRef.current;
    if (!el || decorative) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const box = el.getBoundingClientRect();
      // Trackpad pinches arrive as ctrl+wheel with small deltas.
      const step = e.ctrlKey ? 0.01 : 0.0015;
      zoomAt(
        e.clientX - box.left,
        e.clientY - box.top,
        Math.exp(-e.deltaY * step),
      );
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [maxK, decorative]);

  const onPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
  };
  const onPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    drag.current = { id: d.id, x: e.clientX, y: e.clientY };
    setT((c) => ({ ...c, x: c.x + dx, y: c.y + dy }));
  };
  const endDrag = () => {
    drag.current = null;
  };

  // Zoom buttons work around the middle of the open area.
  const buttonZoom = (factor: number) =>
    zoomAt(openLeft + (W - openLeft) / 2, H / 2, factor);

  const withVisitors = useMemo(
    () => new Set(locations.map((l) => l.country)),
    [locations],
  );

  const dots = locations
    .filter((l) => l.latitude != null && l.longitude != null)
    .filter((l) => view === "world" || l.country === "NG")
    .map((l) => {
      const p = project([l.longitude!, l.latitude!]);
      return p ? { l, x: t.x + p[0] * t.k, y: t.y + p[1] * t.k } : null;
    })
    .filter((d): d is { l: Location; x: number; y: number } => !!d)
    // Biggest first, so small dots sit on top and stay hoverable.
    .sort((a, b) => b.l.visitors - a.l.visitors);

  // City names once zoomed in (the Nigeria view, or the world zoomed past
  // 3x), biggest city first; a name that would overlap one already placed
  // is left off (its dot and hover stay).
  const labelled = new Set<Location>();
  if (view === "nigeria" || t.k >= 3) {
    const boxes: { x1: number; y1: number; x2: number; y2: number }[] = [];
    for (const { l, x, y } of dots) {
      if (!l.city) continue;
      const x1 = x + radius(l.visitors, view) + 6;
      const box = { x1, y1: y - 10, x2: x1 + l.city.length * 7.5, y2: y + 8 };
      const clash = boxes.some(
        (b) => box.x1 < b.x2 && b.x1 < box.x2 && box.y1 < b.y2 && b.y1 < box.y2,
      );
      if (!clash) {
        boxes.push(box);
        labelled.add(l);
      }
    }
  }

  return (
    <div className={cn("absolute inset-0", className)}>
      <svg
        ref={svgRef}
        viewBox={`0 0 ${W} ${H}`}
        width={W}
        height={H}
        role={decorative ? undefined : "img"}
        aria-hidden={decorative || undefined}
        aria-label={
          decorative
            ? undefined
            : dots.length
              ? `Map of visitors right now: ${dots
                  .map((d) => `${placeName(d.l)} ${d.l.visitors}`)
                  .join(", ")}`
              : "Map of visitors right now: none placed"
        }
        className={cn(
          "block select-none",
          decorative
            ? "pointer-events-none"
            : "cursor-grab touch-none active:cursor-grabbing",
        )}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onDoubleClick={(e) => {
          const box = e.currentTarget.getBoundingClientRect();
          zoomAt(e.clientX - box.left, e.clientY - box.top, 2);
        }}
      >
        <g transform={`translate(${t.x} ${t.y}) scale(${t.k})`}>
          {shapes.map((f, i) => {
            const code = String(f.id);
            const isNigeria = code === NIGERIA;
            const lit =
              view === "world" ? withVisitors.has(isoOf(code)) : isNigeria;
            return (
              <path
                key={`${i}-${code}`}
                d={path(f as Feature) ?? undefined}
                vectorEffect="non-scaling-stroke"
                className={cn(
                  "stroke-background",
                  lit
                    ? "fill-primary/20"
                    : view === "nigeria"
                      ? "fill-muted-foreground/10"
                      : "fill-muted-foreground/15",
                )}
                strokeWidth={view === "world" ? 0.5 : 1}
              />
            );
          })}
        </g>
        <g>
          {dots.map(({ l, x, y }) => {
            const r = radius(l.visitors, view);
            return (
              <g
                key={`${l.country}-${l.city}`}
                transform={`translate(${x} ${y})`}
              >
                <title>{`${placeName(l)} · ${l.visitors} ${
                  l.visitors === 1 ? "visitor" : "visitors"
                }`}</title>
                <circle
                  r={r}
                  className="live-map-pulse fill-primary/30 motion-reduce:hidden"
                />
                <circle
                  r={r}
                  className="fill-primary/70 stroke-background"
                  strokeWidth={1.5}
                />
                {labelled.has(l) && (
                  <text
                    x={r + 6}
                    y={4}
                    fontSize={14}
                    className="pointer-events-none fill-foreground/70"
                  >
                    {l.city}
                  </text>
                )}
              </g>
            );
          })}
        </g>
      </svg>

      {!decorative && (
        <div className="absolute bottom-4 right-4 flex flex-col overflow-hidden rounded-lg border bg-background/95 shadow-sm">
          <button
            type="button"
            aria-label="Zoom in"
            onClick={() => buttonZoom(1.6)}
            disabled={t.k >= maxK}
            className="flex size-8 items-center justify-center text-muted-foreground hover:text-foreground disabled:opacity-40"
          >
            <Plus className="size-4" />
          </button>
          <button
            type="button"
            aria-label="Zoom out"
            onClick={() => buttonZoom(1 / 1.6)}
            disabled={t.k <= 1}
            className="flex size-8 items-center justify-center border-t text-muted-foreground hover:text-foreground disabled:opacity-40"
          >
            <Minus className="size-4" />
          </button>
        </div>
      )}
    </div>
  );
}

/**
 * world-atlas ids are ISO 3166 numeric codes; visitor locations carry the
 * two-letter code. Only the countries visitors are likely to come from
 * need mapping for the highlight: the dots themselves don't depend on it.
 */
const NUMERIC_TO_ISO2: Record<string, string> = {
  "566": "NG",
  "826": "GB",
  "840": "US",
  "124": "CA",
  "288": "GH",
  "404": "KE",
  "710": "ZA",
  "276": "DE",
  "250": "FR",
  "528": "NL",
  "372": "IE",
  "784": "AE",
  "682": "SA",
  "356": "IN",
  "156": "CN",
  "036": "AU",
  "076": "BR",
  "724": "ES",
  "380": "IT",
  "204": "BJ",
  "120": "CM",
  "768": "TG",
  "686": "SN",
  "231": "ET",
  "818": "EG",
  "504": "MA",
  "834": "TZ",
  "800": "UG",
  "752": "SE",
  "578": "NO",
  "756": "CH",
  "056": "BE",
  "620": "PT",
  "616": "PL",
  "792": "TR",
  "634": "QA",
  "414": "KW",
  "392": "JP",
  "410": "KR",
  "702": "SG",
};
function isoOf(numeric: string) {
  return NUMERIC_TO_ISO2[numeric] ?? "";
}
