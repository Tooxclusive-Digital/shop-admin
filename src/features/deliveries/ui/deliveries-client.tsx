"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { PiMopedFront } from "react-icons/pi";
import { toast } from "sonner";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useAuthPermissions } from "@/lib/auth/use-permissions";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { FilterChips, type FilterChip } from "@/shared/ui/filter-chips";
import { DataTable } from "@/shared/ui/data-table";
import { NativeSelect, NativeSelectOption } from "@/shared/ui/native-select";
import { getApiErrorMessage } from "@/shared/lib/get-api-error-message";
import {
  useDeliveries,
  useDeliveryStep,
  type DeliveryListItem,
  type DeliveryTab,
} from "../hooks/use-deliveries";
import { riderKey } from "../lib/delivery-format";
import { deliveryColumns, type DeliveryTableMeta } from "./delivery-columns";
import { DeliveryMobileRow } from "./delivery-mobile-row";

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

/** Search the loaded rows: order, tracking number (with or without the
 * dash), customer, area, location, rider or courier. */
function matches(d: DeliveryListItem, query: string) {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  const bare = q.replace(/[\s-]/g, "");
  const hay = [
    d.orderNumber,
    d.trackingCode,
    d.trackingCode?.replace("-", ""),
    d.customerName,
    d.area,
    d.locationName,
    d.rider?.name,
    d.courier?.name,
    d.courier?.ref,
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
  return hay.includes(q) || (bare.length >= 4 && hay.includes(bare));
}

/**
 * The Deliveries page: a table on a computer, rows on a phone (where
 * riders work). New (nobody has it), Mine, and for managers With riders;
 * Done for the last 30 days. Riders take one from New right from the
 * list, and anyone can copy a tracking number to read out or send.
 */
export function DeliveriesClient() {
  const axios = useAxiosAuth();
  const router = useRouter();
  const { data: session } = useSession();
  const { permissions } = useAuthPermissions();
  const { activeStoreId } = useStoreScope();
  const manager = permissions.includes("deliveries.manage");
  const canTake = permissions.includes("deliveries.take");

  const [tab, setTab] = useState<DeliveryTab>("new");
  const [riderId, setRiderId] = useState<string>("");
  const [search, setSearch] = useState("");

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
  const items = useMemo(
    () =>
      (data?.items ?? []).filter(
        (d) =>
          (!showRiderFilter ||
            !riderId ||
            (d.rider && riderKey(d.rider) === riderId)) &&
          matches(d, search),
      ),
    [data?.items, showRiderFilter, riderId, search],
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

  const meta: DeliveryTableMeta = {
    tab,
    showRider: manager && tab !== "mine",
    onTake: canTake && tab === "new" ? take : undefined,
    takingId: step.isPending ? (step.variables?.id ?? null) : null,
  };
  const empty = search.trim()
    ? {
        title: "No deliveries match",
        description: "Try an order number, tracking number or customer.",
      }
    : EMPTY[tab];

  // 20px more room under the header buttons.
  return (
    <section className="pt-5">
      <DataTable
        columns={deliveryColumns(meta)}
        data={items}
        isLoading={isLoading && !data}
        tableMeta={meta}
        disableRowSelection
        onRowClick={(d) => router.push(`/deliveries/${d.id}`)}
        mobileRow={DeliveryMobileRow}
        emptyState={{
          icon: <PiMopedFront />,
          title: empty.title,
          description: empty.description,
        }}
        serverSearch={{
          value: search,
          onChange: setSearch,
          placeholder: "Search order, tracking number, customer...",
        }}
        toolbarLeft={
          <>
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
                className="h-9 w-44"
              >
                <NativeSelectOption value="">Every rider</NativeSelectOption>
                {riders.map(([id, name]) => (
                  <NativeSelectOption key={id} value={id}>
                    {name}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            )}
          </>
        }
      />
    </section>
  );
}
