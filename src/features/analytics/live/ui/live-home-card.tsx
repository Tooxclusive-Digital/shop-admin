"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useSession } from "next-auth/react";
import { Skeleton } from "@/shared/ui/skeleton";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { useLiveView } from "../hooks/use-live-view";
import { LiveGlobe } from "./live-globe";

const count = (n: number) => new Intl.NumberFormat().format(n);

/** Card height (px); the globe is centred on it so Nigeria shows. */
const CARD_H = 224;

/** A smaller globe on phones, so it stays clear of the text. */
function useGlobeSize() {
  const [size, setSize] = useState(380);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 639px)");
    const on = () => setSize(mq.matches ? 240 : 380);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return size;
}

/**
 * Home's live section: visitors on the website right now beside a slowly
 * turning globe with their cities, and the way into the Live view.
 * Shown only to people (and plans) the Live view is for: see Home.
 */
export function LiveHomeCard() {
  const { data: session } = useSession();
  const { activeStoreId } = useStoreScope();
  const { data, isLoading } = useLiveView(
    activeStoreId ?? null,
    session ?? null,
  );

  const globeSize = useGlobeSize();
  const visitors = data?.visitors ?? 0;
  const cities = (data?.locations ?? [])
    .map((l) => l.city)
    .filter((c): c is string => !!c)
    .slice(0, 3);
  const inCart = (data?.stages.cart ?? 0) + (data?.stages.checkingOut ?? 0);

  return (
    <Link
      href="/analytics/live"
      className="group relative block overflow-hidden rounded-xl border bg-card transition-colors hover:border-foreground/20"
      style={{ height: CARD_H }}
    >
      <div className="relative z-10 flex h-full max-w-[60%] flex-col justify-between p-5">
        <div className="flex items-center gap-2 text-[13px] text-muted-foreground">
          <span className="relative flex size-2" aria-hidden="true">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-500 opacity-60 motion-reduce:animate-none" />
            <span className="relative inline-flex size-2 rounded-full bg-emerald-500" />
          </span>
          Live
        </div>

        <div>
          {isLoading ? (
            <Skeleton className="h-9 w-24" />
          ) : (
            <div className="text-3xl font-semibold tracking-tight tabular-nums">
              {count(visitors)}
            </div>
          )}
          <div className="mt-1 text-sm text-muted-foreground">
            {visitors === 1 ? "visitor" : "visitors"} on your website right now
          </div>
          {visitors > 0 && (cities.length > 0 || inCart > 0) && (
            <div className="mt-2 truncate text-[13px] text-muted-foreground">
              {cities.length > 0 && <>Mostly in {cities.join(", ")}</>}
              {cities.length > 0 && inCart > 0 && " · "}
              {inCart > 0 && <>{count(inCart)} with a cart</>}
            </div>
          )}
        </div>

        <div className="flex items-center gap-1 text-sm font-medium text-primary">
          Open Live view
          <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
        </div>
      </div>

      {/* Centred on the card's middle, cut by its top and bottom edges,
          so Nigeria (just above the globe's centre) is always in view. */}
      <div
        className="pointer-events-none absolute -right-20 sm:right-8 lg:right-[12%]"
        style={{ top: (CARD_H - globeSize) / 2 }}
      >
        <LiveGlobe locations={data?.locations ?? []} size={globeSize} />
      </div>
    </Link>
  );
}
