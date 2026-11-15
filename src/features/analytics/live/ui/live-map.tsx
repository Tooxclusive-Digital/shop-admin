"use client";

import { useMemo } from "react";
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

const W = 960;
const H = 480;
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

/**
 * Where live visitors are: a dot per city, larger with more visitors, on a
 * flat world map, or zoomed to Nigeria (where most merchants' visitors
 * are, and which is one blob at world scale). Drawn here from outline
 * data: no map service, no API key. Colours come from the theme, so it
 * reads in light and dark mode.
 */
export function LiveMap({
  locations,
  view,
  className,
}: {
  locations: Location[];
  view: MapView;
  className?: string;
}) {
  const { shapes, project } = useMemo(() => {
    if (view === "nigeria") {
      const nigeria = region.features.find((f) => f.id === NIGERIA)!;
      const projection = geoMercator().fitExtent(
        [
          [40, 24],
          [W - 40, H - 24],
        ],
        nigeria as Feature,
      );
      return {
        shapes: region.features,
        project: projection,
      };
    }
    const features = world.features.filter((f) => f.id !== ANTARCTICA);
    const projection = geoEqualEarth().fitExtent(
      [
        [8, 8],
        [W - 8, H - 8],
      ],
      { type: "FeatureCollection", features } as FeatureCollection,
    );
    return { shapes: features, project: projection };
  }, [view]);

  const path = useMemo(() => geoPath(project), [project]);

  const withVisitors = useMemo(
    () => new Set(locations.map((l) => l.country)),
    [locations],
  );

  const dots = locations
    .filter((l) => l.latitude != null && l.longitude != null)
    .filter((l) => view === "world" || l.country === "NG")
    .map((l) => {
      const p = project([l.longitude!, l.latitude!]);
      return p ? { l, x: p[0], y: p[1] } : null;
    })
    .filter((d): d is { l: Location; x: number; y: number } => !!d)
    // Biggest first, so small dots sit on top and stay hoverable.
    .sort((a, b) => b.l.visitors - a.l.visitors);

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      role="img"
      aria-label={
        dots.length
          ? `Map of visitors right now: ${dots
              .map((d) => `${placeName(d.l)} ${d.l.visitors}`)
              .join(", ")}`
          : "Map of visitors right now: none placed"
      }
      className={cn("h-auto w-full", className)}
    >
      <g>
        {shapes.map((f) => {
          const code = String(f.id);
          const isNigeria = code === NIGERIA;
          const lit =
            view === "world" ? withVisitors.has(isoOf(code)) : isNigeria;
          return (
            <path
              key={code + (f.properties?.name ?? "")}
              d={path(f as Feature) ?? undefined}
              className={cn(
                "stroke-background",
                lit ? "fill-primary/15" : "fill-muted",
                view === "nigeria" && !isNigeria && "fill-muted/50",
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
            </g>
          );
        })}
      </g>
    </svg>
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
