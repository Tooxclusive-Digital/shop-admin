"use client";

import { useMemo, useState } from "react";
import { EDGE } from "@/shared/config/section-edges";
import { useSession } from "next-auth/react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useRouter } from "next/navigation";
import Loading from "@/shared/ui/loading";
import { EmptyState } from "@/shared/ui/empty-state";
import { FaBoxOpen, FaExchangeAlt, FaMoneyBillWave } from "react-icons/fa";
import { X } from "lucide-react";
import { SettingsHero, type HeroIconSpec } from "@/shared/ui/settings-hero";
import { BackButton } from "@/shared/ui/back-button";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { FormActionBar } from "@/shared/ui/form-action-bar";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { useGetStoreLocations } from "@/features/inventory/core/hooks/use-inventory";
import { usePersonLocations } from "@/features/location-access/use-person-locations";
import { useGetOrder } from "../hooks/use-orders";
import {
  useExchangeStock,
  useGetReturn,
  useProcessReturn,
} from "../hooks/use-returns";
import {
  getReturnStatusLabel,
  getReturnStatusVariant,
} from "@/shared/lib/status-variants";
import { useFormatMoney } from "@/shared/utils/format-money";
import {
  VariantPickerSheet,
  type PickedItem,
} from "@/shared/ui/variant-picker-sheet";
import type {
  ReturnItemDisposition,
  ReturnItemResolution,
} from "../types/return.type";

/**
 * Why this page exists, before the per-line controls below — same job
 * PluginsHero/IntegrationsHero do on their own pages. A merchant here
 * is making two separate decisions per item (what physically happened
 * to it, and what the customer gets back for it) and the plain controls
 * alone don't make that split obvious on first use.
 */
function ProcessReturnHero({ statusBadge }: { statusBadge: React.ReactNode }) {
  const icons: HeroIconSpec[] = [
    { key: "restock", icon: FaBoxOpen, accent: "#2563eb" },
    { key: "refund", icon: FaMoneyBillWave, accent: "#059669" },
    { key: "exchange", icon: FaExchangeAlt, accent: "#d97706" },
  ];

  return (
    <SettingsHero
      title={
        <span className="inline-flex items-center gap-2.5">
          Process return
          {statusBadge}
        </span>
      }
      tagline="Two decisions per item, not one."
      icons={icons}
    >
      <p className="text-sm leading-relaxed text-foreground/80">
        For each line, say what actually happened to the item —{" "}
        <span className="font-medium text-foreground">restocked</span>,
        missing or discarded — and separately, what the customer gets for
        it: a{" "}
        <span className="font-medium text-foreground">refund</span>,{" "}
        <span className="font-medium text-foreground">store credit</span> to
        spend next time, an{" "}
        <span className="font-medium text-foreground">exchange</span> for
        something else, or nothing. The two don&apos;t have to match — an
        item can be discarded and still refunded, or restocked and
        exchanged instead.
      </p>
    </SettingsHero>
  );
}

type LineDraft = {
  disposition: ReturnItemDisposition;
  restockLocationId: string;
  resolution: ReturnItemResolution;
  exchange: PickedItem | null;
};

const DISPOSITIONS: { value: ReturnItemDisposition; label: string }[] = [
  { value: "restocked", label: "Restock" },
  { value: "missing", label: "Missing" },
  { value: "discarded", label: "Discard" },
  { value: "other", label: "Other" },
];

const RESOLUTIONS: { value: ReturnItemResolution; label: string }[] = [
  { value: "refund", label: "Refund" },
  // The customer keeps the value to spend next time; no money goes out.
  { value: "store_credit", label: "Store credit" },
  { value: "exchange", label: "Exchange" },
  { value: "none", label: "No payout" },
];

export default function ProcessReturnClient({
  returnId,
}: {
  returnId: string;
}) {
  const { data: session, status: authStatus } = useSession();
  const axios = useAxiosAuth();
  const router = useRouter();
  const { activeStoreId } = useStoreScope();
  const { money } = useFormatMoney();

  const { data: ret, isLoading: returnLoading } = useGetReturn(
    session,
    axios,
    returnId,
  );
  const { data: order, isLoading: orderLoading } = useGetOrder(
    session,
    axios,
    ret?.orderId,
  );
  const { data: locations = [] } = useGetStoreLocations(
    activeStoreId,
    session,
    axios,
  );
  const processReturn = useProcessReturn(session, axios);

  const [drafts, setDrafts] = useState<Record<string, LineDraft>>({});
  const [exchangePickerFor, setExchangePickerFor] = useState<string | null>(
    null,
  );
  const [error, setError] = useState<string | null>(null);
  // An exchange that costs less than what came back: where the rest goes.
  const [remainder, setRemainder] = useState<"store_credit" | "refund">(
    "store_credit",
  );
  // Where an exchange's replacement comes from, when the office picks
  // one; otherwise the order's own location, if it has it.
  const [shipFrom, setShipFrom] = useState<string>("");

  const orderItemsById = useMemo(
    () => new Map((order?.items ?? []).map((it) => [it.id, it])),
    [order],
  );

  // Restock where the person is working, from their own locations
  // (docs/location-access/plan.md); the picker still offers the rest of
  // theirs.
  const { mine: restockLocations, preferredId: preferredRestockId } =
    usePersonLocations(locations, (l) => l.locationId);
  const defaultLocationId = preferredRestockId ?? "";

  const getDraft = (returnItemId: string): LineDraft =>
    drafts[returnItemId] ?? {
      disposition: "restocked",
      restockLocationId: defaultLocationId,
      resolution: "refund",
      exchange: null,
    };

  // The replacements picked so far, to see where they're in stock.
  const exchangePicks = (ret?.items ?? []).flatMap((item) => {
    const draft = getDraft(item.id);
    return draft.resolution === "exchange" && draft.exchange
      ? [
          {
            variantId: draft.exchange.variantId,
            quantity: draft.exchange.quantity,
          },
        ]
      : [];
  });
  const { data: stock, isFetching: stockLoading } = useExchangeStock(
    returnId,
    exchangePicks,
    session,
    axios,
  );
  const orderLocation = stock?.locations.find((l) => l.isOrderLocation);
  const anyHasIt = !!stock?.locations.some((l) => l.enough);
  const chosenFrom = stock?.locations.find((l) => l.id === shipFrom);
  // The office's pick while it still has it; else the order's own
  // location when it has it; else nothing, and they must choose.
  const replacementFrom =
    chosenFrom?.enough
      ? chosenFrom.id
      : orderLocation?.enough
        ? orderLocation.id
        : "";

  const setDraft = (returnItemId: string, patch: Partial<LineDraft>) => {
    setError(null);
    setDrafts((prev) => ({
      ...prev,
      [returnItemId]: { ...getDraft(returnItemId), ...patch },
    }));
  };

  if (authStatus === "loading" || returnLoading || orderLoading) {
    return <Loading />;
  }

  if (!ret) {
    return (
      <EmptyState
        icon={<FaBoxOpen />}
        title="Return not found"
        description="This return may not exist, or the link is no longer valid."
        primaryAction={{ label: "Back to orders", href: "/sales/orders" }}
      />
    );
  }

  const isProcessable = ret.status === "requested" || ret.status === "open";
  const backHref = `/sales/orders/${ret.orderId}`;

  // Exchanges: what came back pays for the replacement, so the customer
  // pays only the difference, or gets the rest back.
  const exchange = (() => {
    let returned = 0;
    let replacement = 0;
    let any = false;
    for (const item of ret.items) {
      const draft = getDraft(item.id);
      if (draft.resolution !== "exchange" || !draft.exchange) continue;
      any = true;
      returned +=
        Number(orderItemsById.get(item.orderItemId)?.unitPrice ?? 0) *
        item.quantity;
      replacement +=
        Number(draft.exchange.unitPrice ?? 0) * draft.exchange.quantity;
    }
    return any
      ? { returned, replacement, difference: replacement - returned }
      : null;
  })();
  const hasCustomer = !!order?.customerId;

  const handleSubmit = () => {
    for (const item of ret.items) {
      const draft = getDraft(item.id);
      if (draft.disposition === "restocked" && !draft.restockLocationId) {
        setError(
          `Select a restock location for ${
            orderItemsById.get(item.orderItemId)?.name ?? "this line"
          }`,
        );
        return;
      }
      if (draft.resolution === "exchange" && !draft.exchange) {
        setError(
          `Pick a replacement item for ${
            orderItemsById.get(item.orderItemId)?.name ?? "this line"
          }`,
        );
        return;
      }
    }

    if (exchangePicks.length > 0 && !replacementFrom) {
      setError(
        anyHasIt
          ? "Choose where the replacement comes from."
          : "No location has the replacement in stock. Restock it, or pick another replacement.",
      );
      return;
    }

    setError(null);
    processReturn.mutate(
      {
        returnId,
        orderId: ret.orderId,
        input: {
          items: ret.items.map((item) => {
            const draft = getDraft(item.id);
            return {
              returnItemId: item.id,
              disposition: draft.disposition,
              restockLocationId:
                draft.disposition === "restocked"
                  ? draft.restockLocationId
                  : undefined,
              resolution: draft.resolution,
              exchange:
                draft.resolution === "exchange" && draft.exchange
                  ? {
                      variantId: draft.exchange.variantId,
                      quantity: draft.exchange.quantity,
                    }
                  : undefined,
            };
          }),
          exchangeRemainder:
            exchange && exchange.difference < 0
              ? hasCustomer
                ? remainder
                : "refund"
              : undefined,
          exchangeLocationId:
            exchangePicks.length > 0 ? replacementFrom : undefined,
        },
      },
      {
        onSuccess: (data) => {
          router.push(
            data.exchangeOrder
              ? `/sales/orders/${data.exchangeOrder.id}`
              : backHref,
          );
        },
        onError: (err) => setError((err as Error).message),
      },
    );
  };

  return (
    <section className="space-y-6">
      <BackButton href={backHref} label="Back to order" />

      {/* No PageHeader: the hero carries the title, same as Plugins/
          Integrations. Status badge sits right beside "Process return"
          in the heading, not off on its own in the top corner. */}
      <ProcessReturnHero
        statusBadge={
          <Badge variant={getReturnStatusVariant(ret.status)}>
            {getReturnStatusLabel(ret.status)}
          </Badge>
        }
      />

      {!isProcessable && (
        <div className="rounded-lg border bg-muted/40 px-4 py-3 text-sm text-muted-foreground">
          This return is <span className="font-medium">{ret.status}</span>{" "}
          and can no longer be processed.
        </div>
      )}

      <div className={`rounded-lg border bg-card ${EDGE.stock}`}>
        {ret.reason && (
          <div className="border-b px-4 py-2.5 text-sm">
            <span className="text-muted-foreground">Reason:</span>{" "}
            {ret.reason}
          </div>
        )}

        <div className="divide-y">
          {ret.items.map((item) => {
            const orderItem = orderItemsById.get(item.orderItemId);
            const draft = getDraft(item.id);

            return (
              <div key={item.id} className="p-4 space-y-3">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-sm font-medium leading-tight">
                      {orderItem?.name ?? "Item"}{" "}
                      <span className="font-normal text-muted-foreground">
                        × {item.quantity}
                      </span>
                    </p>
                    {item.reason && (
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {item.reason}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Select
                    value={draft.disposition}
                    onValueChange={(v) =>
                      setDraft(item.id, {
                        disposition: v as ReturnItemDisposition,
                      })
                    }
                    disabled={!isProcessable}
                  >
                    <SelectTrigger className="h-8 w-[130px] text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {DISPOSITIONS.map((d) => (
                        <SelectItem key={d.value} value={d.value}>
                          {d.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  {draft.disposition === "restocked" && (
                    <Select
                      value={draft.restockLocationId}
                      onValueChange={(v) =>
                        setDraft(item.id, { restockLocationId: v })
                      }
                      disabled={!isProcessable}
                    >
                      <SelectTrigger className="h-8 w-[150px] text-xs">
                        <SelectValue placeholder="Location" />
                      </SelectTrigger>
                      <SelectContent>
                        {restockLocations.map((loc) => (
                          <SelectItem
                            key={loc.locationId}
                            value={loc.locationId}
                          >
                            {loc.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}

                  <span className="text-xs text-muted-foreground">→</span>

                  <Select
                    value={draft.resolution}
                    onValueChange={(v) =>
                      setDraft(item.id, {
                        resolution: v as ReturnItemResolution,
                      })
                    }
                    disabled={!isProcessable}
                  >
                    <SelectTrigger className="h-8 w-[130px] text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {RESOLUTIONS.map((r) => (
                        <SelectItem key={r.value} value={r.value}>
                          {r.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  {draft.resolution === "exchange" &&
                    (draft.exchange ? (
                      <div className="flex h-8 items-center gap-1 rounded-md border bg-muted/30 pl-2.5 pr-1 text-xs">
                        <button
                          type="button"
                          disabled={!isProcessable}
                          onClick={() => setExchangePickerFor(item.id)}
                          className="flex items-center gap-1.5 hover:opacity-80"
                        >
                          <span className="font-medium">
                            {draft.exchange.productName ?? "Product"}
                            {draft.exchange.title
                              ? ` — ${draft.exchange.title}`
                              : ""}
                          </span>
                          <span className="text-muted-foreground">
                            × {draft.exchange.quantity}
                            {draft.exchange.unitPrice != null &&
                              ` · ${money(draft.exchange.unitPrice)}`}
                          </span>
                        </button>
                        <button
                          type="button"
                          disabled={!isProcessable}
                          onClick={() => setDraft(item.id, { exchange: null })}
                          aria-label="Remove selected replacement item"
                          className="flex h-6 w-6 shrink-0 items-center justify-center rounded hover:bg-muted disabled:cursor-not-allowed"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ) : (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-8 text-xs"
                        disabled={!isProcessable}
                        onClick={() => setExchangePickerFor(item.id)}
                      >
                        Pick replacement
                      </Button>
                    ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {exchange && (
        <div className="space-y-2 rounded-lg border bg-card px-4 py-3 text-sm">
          <div className="flex justify-between gap-4">
            <span className="text-muted-foreground">Returned for exchange</span>
            <span className="tabular-nums">{money(exchange.returned)}</span>
          </div>
          <div className="flex justify-between gap-4">
            <span className="text-muted-foreground">Replacement</span>
            <span className="tabular-nums">{money(exchange.replacement)}</span>
          </div>
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-muted-foreground">Replacement from</span>
              <Select
                value={replacementFrom}
                onValueChange={setShipFrom}
                disabled={!isProcessable || !stock}
              >
                <SelectTrigger className="h-8 w-[230px] text-xs">
                  <SelectValue
                    placeholder={
                      stockLoading ? "Checking stock…" : "Choose a location"
                    }
                  />
                </SelectTrigger>
                <SelectContent>
                  {(stock?.locations ?? []).map((loc) => (
                    <SelectItem
                      key={loc.id}
                      value={loc.id}
                      disabled={!loc.enough}
                    >
                      {loc.name} ·{" "}
                      {loc.enough
                        ? `${loc.units} in stock`
                        : loc.units > 0
                          ? `only ${loc.units}`
                          : "none"}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {stock && !stockLoading && !orderLocation?.enough && (
              <p className="text-xs text-amber-700 dark:text-amber-400">
                {!anyHasIt
                  ? "No location has the replacement in stock. Restock it, or pick another replacement."
                  : `${orderLocation?.name ?? "The order's shop"} doesn't have it. Choose where it comes from: it then needs delivering to the customer, or moving to ${orderLocation?.name ?? "the shop"} first.`}
              </p>
            )}
          </div>
          <p className="border-t pt-2 font-medium">
            {exchange.difference > 0
              ? `The customer pays ${money(exchange.difference)} on the exchange order.`
              : exchange.difference === 0
                ? "Even swap: the exchange order is paid in full."
                : `${money(-exchange.difference)} left over.`}
          </p>
          {exchange.difference < 0 &&
            (hasCustomer ? (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-muted-foreground">Give it as</span>
                <Select
                  value={remainder}
                  onValueChange={(v) =>
                    setRemainder(v as "store_credit" | "refund")
                  }
                  disabled={!isProcessable}
                >
                  <SelectTrigger className="h-8 w-[150px] text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="store_credit">Store credit</SelectItem>
                    <SelectItem value="refund">Refund</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            ) : (
              <p className="text-muted-foreground">
                It&apos;s refunded: the order has no customer to keep it as
                store credit.
              </p>
            ))}
        </div>
      )}

      {error && <p className="text-sm text-destructive">{error}</p>}

      {isProcessable && (
        <FormActionBar>
          <Button
            type="button"
            onClick={handleSubmit}
            isLoading={processReturn.isPending}
            disabled={processReturn.isPending}
          >
            Confirm & process
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => router.push(backHref)}
            disabled={processReturn.isPending}
          >
            Cancel
          </Button>
        </FormActionBar>
      )}

      <VariantPickerSheet
        storeId={activeStoreId}
        open={!!exchangePickerFor}
        onClose={() => setExchangePickerFor(null)}
        title="Pick a replacement item"
        description="The customer will receive this instead."
        requireStock={false}
        submitLabel="Use item"
        onSubmit={(items) => {
          // Single-item exchange per line — take only the first pick if
          // more than one was somehow selected.
          const [picked] = items;
          if (picked && exchangePickerFor) {
            setDraft(exchangePickerFor, { exchange: picked });
          }
          setExchangePickerFor(null);
        }}
      />
    </section>
  );
}
