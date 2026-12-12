"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { ChevronRight, PackageCheck } from "lucide-react";
import { PiChartLine, PiMopedFront } from "react-icons/pi";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/shared/ui/tabs";
import { useReportsTab } from "@/features/reports/hooks/use-reports-tab";
import { ReportShortcuts } from "@/features/reports/ui/report-shortcuts";
import { toast } from "sonner";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useAuthPermissions } from "@/lib/auth/use-permissions";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { FilterChips, type FilterChip } from "@/shared/ui/filter-chips";
import { EmptyState } from "@/shared/ui/empty-state";
import Loading from "@/shared/ui/loading";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { NativeSelect, NativeSelectOption } from "@/shared/ui/native-select";
import { getApiErrorMessage } from "@/shared/lib/get-api-error-message";
import {
  getDeliveryStatusLabel,
  getDeliveryStatusVariant,
} from "@/shared/lib/status-variants";
import {
  useDeliveries,
  useDeliveryStep,
  type DeliveryListItem,
  type DeliveryTab,
} from "../hooks/use-deliveries";
import {
  formatWhen,
  plural,
  riderKey,
  sinceLabel,
} from "../lib/delivery-format";

const EMPTY: Record<DeliveryTab, { title: string; description: string }> = {
  new: {
    title: "Nothing waiting",
    description:
      "When an order needs delivering from your locations, it shows here for someone to take.",
  },
  mine: {
    title: "No deliveries with you",
    description: "Take one from New and it moves here until it's delivered.",
  },
  riders: {
    title: "Nobody has a delivery",
    description: "Deliveries someone has taken show here until they're done.",
  },
  done: {
    title: "Nothing delivered yet",
    description: "Deliveries from the last 30 days show here.",
  },
};

// How each delivery went, then how each rider did.
const REPORT_KEYS = ["delivery_details", "delivery_riders"];

/**
 * The Deliveries page, with a Reports tab for plans without the reports
 * hub (useReportsTab), as on Transfers. Riders don't run reports, so
 * they see the list alone.
 */
export function DeliveriesClient() {
  const reportsTab = useReportsTab();
  if (!reportsTab.show) return <DeliveriesList />;

  return (
    <Tabs defaultValue={reportsTab.startOnReports ? "reports" : "deliveries"}>
      <TabsList>
        <TabsTrigger value="deliveries" className="gap-2">
          <PiMopedFront className="size-4" aria-hidden />
          Deliveries
        </TabsTrigger>
        <TabsTrigger value="reports" className="gap-2">
          <PiChartLine className="size-4" aria-hidden />
          Reports
        </TabsTrigger>
      </TabsList>
      <TabsContent value="deliveries" className="mt-4">
        <DeliveriesList />
      </TabsContent>
      <TabsContent value="reports" className="mt-4">
        <ReportShortcuts
          keys={REPORT_KEYS}
          backTo={{ href: "/deliveries?tab=reports", label: "Deliveries" }}
        />
      </TabsContent>
    </Tabs>
  );
}

/**
 * The deliveries, made for a phone: New (nobody has it), Mine, and for
 * managers With riders; Done for the last 30 days. Riders take one from
 * New right from the list.
 */
function DeliveriesList() {
  const axios = useAxiosAuth();
  const router = useRouter();
  const { data: session } = useSession();
  const { permissions } = useAuthPermissions();
  const { activeStoreId } = useStoreScope();
  const manager = permissions.includes("deliveries.manage");
  const canTake = permissions.includes("deliveries.take");

  const [tab, setTab] = useState<DeliveryTab>("new");
  const [riderId, setRiderId] = useState<string>("");

  const { data, isLoading } = useDeliveries(
    tab,
    { storeId: activeStoreId },
    session,
    axios,
  );
  const step = useDeliveryStep(axios);

  const chips = useMemo<FilterChip<DeliveryTab>[]>(() => {
    const c = data?.counts;
    return [
      { value: "new", label: "New", count: c?.new },
      { value: "mine", label: "Mine", count: c?.mine },
      ...(manager
        ? [
            {
              value: "riders" as const,
              label: "With riders",
              count: c?.riders ?? undefined,
            },
          ]
        : []),
      { value: "done", label: "Done" },
    ];
  }, [data?.counts, manager]);

  // Managers narrow With riders and Done to one rider.
  const riders = useMemo(() => {
    const seen = new Map<string, string>();
    for (const d of data?.items ?? []) {
      if (d.rider) seen.set(riderKey(d.rider), d.rider.name ?? "Unnamed");
    }
    return [...seen].sort((a, b) => a[1].localeCompare(b[1]));
  }, [data?.items]);
  const showRiderFilter =
    manager && (tab === "riders" || tab === "done") && riders.length > 1;
  const items = (data?.items ?? []).filter(
    (d) =>
      !showRiderFilter || !riderId || (d.rider && riderKey(d.rider) === riderId),
  );

  const take = (d: DeliveryListItem) =>
    step.mutate(
      { id: d.id, step: { kind: "claim" } },
      {
        onSuccess: () => {
          toast.success(`${d.orderNumber} is yours`);
          router.push(`/deliveries/${d.id}`);
        },
        onError: (e) => toast.error(getApiErrorMessage(e)),
      },
    );

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <FilterChips
          value={tab}
          onChange={(t) => {
            setTab(t);
            setRiderId("");
          }}
          chips={chips}
          wrap={false}
          scrollable
        />
        {showRiderFilter && (
          <NativeSelect
            aria-label="Rider"
            value={riderId}
            onChange={(e) => setRiderId(e.target.value)}
            className="w-44"
          >
            <NativeSelectOption value="">Every rider</NativeSelectOption>
            {riders.map(([id, name]) => (
              <NativeSelectOption key={id} value={id}>
                {name}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        )}
      </div>

      {isLoading && !data ? (
        <Loading />
      ) : items.length === 0 ? (
        <EmptyState
          icon={<PiMopedFront />}
          title={EMPTY[tab].title}
          description={EMPTY[tab].description}
        />
      ) : (
        <ul className="divide-y overflow-hidden rounded-lg border bg-card">
          {items.map((d) => (
            <li key={d.id}>
              <DeliveryRow
                d={d}
                tab={tab}
                showRider={manager && tab !== "mine"}
                onTake={canTake && tab === "new" ? () => take(d) : undefined}
                taking={step.isPending && step.variables?.id === d.id}
              />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function DeliveryRow({
  d,
  tab,
  showRider,
  onTake,
  taking,
}: {
  d: DeliveryListItem;
  tab: DeliveryTab;
  showRider: boolean;
  onTake?: () => void;
  taking: boolean;
}) {
  // Out: how long it's been on the road. Otherwise how long it's waited.
  const since =
    d.status === "out" && d.outAt
      ? sinceLabel(d.outAt)
      : sinceLabel(d.createdAt);
  const facts = [
    d.area,
    plural(d.itemCount, "item"),
    tab === "done"
      ? formatWhen(d.deliveredAt ?? d.updatedAt)
      : since
        ? `${d.status === "out" ? "out" : "waiting"} ${since}`
        : null,
  ].filter(Boolean);

  return (
    <div className="flex items-center gap-3 px-4 py-3">
      <Link
        href={`/deliveries/${d.id}`}
        className="min-w-0 flex-1 active:opacity-70"
      >
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-medium">{d.orderNumber}</span>
          <Badge variant={getDeliveryStatusVariant(d.status)}>
            {getDeliveryStatusLabel(d.status)}
          </Badge>
          {!d.paid && d.status !== "delivered" && d.status !== "cancelled" && (
            <Badge variant="danger">Not fully paid</Badge>
          )}
          {d.flagged && <Badge variant="warning">Check: no code</Badge>}
        </div>
        <div className="mt-1 text-xs text-muted-foreground tabular-nums">
          {facts.join(" · ")}
        </div>
        {(showRider && d.rider) || (d.failedReason && d.status === "ready") ? (
          <div className="mt-1 text-xs text-muted-foreground">
            {showRider && d.rider ? <span>{d.rider.name}</span> : null}
            {d.failedReason && d.status === "ready" ? (
              <span className="text-destructive">
                {showRider && d.rider ? " · " : ""}
                Tried {plural(d.failedCount, "time")} before
              </span>
            ) : null}
          </div>
        ) : null}
      </Link>
      {onTake ? (
        <Button size="sm" onClick={onTake} disabled={taking}>
          <PackageCheck className="size-4" />
          I&apos;ll take it
        </Button>
      ) : (
        <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
      )}
    </div>
  );
}
