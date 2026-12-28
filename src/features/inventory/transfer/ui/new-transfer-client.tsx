/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useSession } from "next-auth/react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { toast } from "sonner";
import { FormEvent, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeftRight } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { useDone } from "@/shared/hooks/use-done";
import { FormActionBar } from "@/shared/ui/form-action-bar";
import { Input } from "@/shared/ui/input";
import Loading from "@/shared/ui/loading";
import { EmptyState } from "@/shared/ui/empty-state";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { usePersonLocations } from "@/features/location-access/use-person-locations";
import {
  VariantPickerSheet,
  PickedItem,
} from "@/shared/ui/variant-picker-sheet";
import { BackButton } from "@/shared/ui/back-button";
import { useGetStoreLocations } from "../../core/hooks/use-inventory";
import { sortActiveLocations } from "../../core/lib/sort-locations";
import {
  useTransferPlaces,
  useTransferSuggestions,
  type CreateTransferPayload,
} from "../hooks/use-transfers";
import { TransferLineRow, type TransferLine } from "./transfer-line-row";
import type { DestinationVariant, TransferPlace } from "../types/transfer.type";
import {
  DestinationLine,
  useTransferMatch,
} from "./transfer-destination-match";

// A fixed destination, not router.back(): opened from a link or a new
// tab, history back would leave the admin entirely.
const TRANSFERS_HREF = "/inventory/transfers";

type Props = {
  /** The origin to start on, e.g. the inventory tab it was opened from. */
  initialFromLocationId?: string;
  /** The destination to start on (a Rebalance Suggestions route). */
  initialToLocationId?: string;
  /**
   * Opened from a Rebalance Suggestions route: its window, so the items
   * it suggested fill the transfer.
   */
  suggested?: { since?: string; until?: string; storeId?: string };
  /**
   * send: a draft leaving one of the person's locations (the default).
   * request: a Sales Lead asking for stock for one of theirs; the origin
   * accepts or declines it (docs/transfers/plan.md).
   */
  mode?: "send" | "request";
};

/**
 * Its own page rather than a sheet, laid out like the edit items page: the
 * two locations and the reference up top, the items below, and the picker
 * sheet only for adding items.
 */
export function NewTransferPage({
  initialFromLocationId,
  initialToLocationId,
  suggested,
  mode = "send",
}: Props) {
  const isRequest = mode === "request";
  const router = useRouter();
  const axios = useAxiosAuth();
  const { activeStoreId, myLocations } = useStoreScope();
  const { data: session } = useSession();
  const queryClient = useQueryClient();

  const { data: locations = [], isLoading } = useGetStoreLocations(
    activeStoreId,
    session,
    axios,
  );
  const activeLocations = useMemo(
    () => sortActiveLocations(locations),
    [locations],
  );

  const [fromLocationId, setFromLocationId] = useState(
    initialFromLocationId ?? "",
  );
  const [toLocationId, setToLocationId] = useState(initialToLocationId ?? "");
  const [reference, setReference] = useState("");
  const [notes, setNotes] = useState("");
  const [lines, setLines] = useState<TransferLine[]>([]);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Sending: stock goes out only from the person's own locations (any
  // location can receive it). Requesting: it comes to one of theirs, from
  // anywhere else. Their side starts where they're working
  // (docs/location-access/plan.md).
  const { mine, preferredId } = usePersonLocations(
    activeLocations,
    (l) => l.locationId,
  );
  const pickMine = (asked: string) =>
    mine.find((l) => l.locationId === asked) ??
    mine.find((l) => l.locationId === preferredId) ??
    mine[0];

  // This store's locations, then those of the person's other stores: a
  // transfer can go to (or a request come from) another store of the
  // company (docs/transfers/plan.md, phase 3).
  // The far end can be any location in the company: its people do that
  // end's step, so the person here needn't work in that store.
  const { data: places = [] } = useTransferPlaces(session, axios);
  const storeNameOf = (storeId: string | null | undefined) =>
    places.find((l) => l.storeId === storeId)?.storeName ??
    myLocations.find((l) => l.storeId === storeId)?.storeName ??
    null;
  const thisStoreName = storeNameOf(activeStoreId) ?? "This store";
  const here = (l: (typeof activeLocations)[number]): TransferPlace => ({
    locationId: l.locationId,
    name: l.name,
    type: l.type,
    storeId: activeStoreId ?? "",
    storeName: thisStoreName,
  });
  const elsewhere: TransferPlace[] = places
    .filter((l) => l.storeId !== activeStoreId)
    .map((l) => ({
      locationId: l.id,
      name: l.name,
      type: l.type,
      storeId: l.storeId,
      storeName: l.storeName,
    }));

  const mySideRow = pickMine(isRequest ? toLocationId : fromLocationId);
  const mySide = mySideRow ? here(mySideRow) : undefined;

  // From a Rebalance Suggestions route: its items fill the transfer once,
  // when the origin is one the person can send from.
  const suggestions = useTransferSuggestions(
    session,
    axios,
    suggested && !isRequest
      ? {
          fromLocationId: initialFromLocationId,
          toLocationId: initialToLocationId,
          ...suggested,
        }
      : null,
  );
  const [seeded, setSeeded] = useState(false);
  if (
    !seeded &&
    suggestions.data &&
    mySide?.locationId === initialFromLocationId
  ) {
    setSeeded(true);
    setLines(
      suggestions.data.map((l) => ({
        productVariantId: l.productVariantId,
        quantity: String(l.quantity),
        productName: l.productName,
        variantTitle: l.variantTitle,
        sku: l.sku,
      })),
    );
  }
  const otherOptions: TransferPlace[] = [
    ...activeLocations
      .filter((l) => l.locationId !== mySide?.locationId)
      .map(here),
    ...elsewhere,
  ];
  const otherSide = otherOptions.find(
    (l) => l.locationId === (isRequest ? fromLocationId : toLocationId),
  );
  const from = isRequest ? otherSide : mySide;
  const to = isRequest ? mySide : otherSide;
  const fromOptions = isRequest ? otherOptions : mine.map(here);
  const toOptions = isRequest ? mine.map(here) : otherOptions;

  // Between stores: what each line becomes in the other store. Picks
  // override the match, per source variant.
  const crossStore = !!from && !!to && from.storeId !== to.storeId;
  const destination = to;
  const matchQuery = useTransferMatch(
    from?.locationId,
    to?.locationId,
    lines.map((l) => l.productVariantId),
    crossStore,
  );
  const [picks, setPicks] = useState<Record<string, DestinationVariant>>({});
  const [matchFor, setMatchFor] = useState<string | null>(null);
  const matchOf = (variantId: string) =>
    matchQuery.data?.lines.find((l) => l.productVariantId === variantId)
      ?.match ?? null;

  const setLine = (idx: number, patch: Partial<TransferLine>) =>
    setLines((prev) =>
      prev.map((l, i) => (i === idx ? { ...l, ...patch } : l)),
    );

  const removeLine = (idx: number) =>
    setLines((prev) => prev.filter((_, i) => i !== idx));

  const handlePickItems = (items: PickedItem[]) => {
    setLines((prev) => {
      const next = [...prev];
      for (const picked of items) {
        const existingIdx = next.findIndex(
          (l) => l.productVariantId === picked.variantId,
        );
        if (existingIdx >= 0) {
          const current = Number(next[existingIdx].quantity) || 0;
          next[existingIdx] = {
            ...next[existingIdx],
            quantity: String(current + picked.quantity),
          };
        } else {
          next.push({
            productVariantId: picked.variantId,
            quantity: String(picked.quantity),
            productName: picked.productName ?? null,
            variantTitle: picked.title ?? null,
            sku: picked.sku ?? null,
          });
        }
      }
      return next;
    });
    setPickerOpen(false);
  };

  const saved = useDone();
  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const items = lines
      .filter((l) => l.productVariantId && Number(l.quantity) > 0)
      .map((l) => ({
        productVariantId: l.productVariantId,
        quantity: Number(l.quantity),
        // Between stores: the product it becomes there. Left out with no
        // match: dispatch makes a Draft copy.
        ...(crossStore
          ? {
              toVariantId:
                picks[l.productVariantId]?.id ??
                matchOf(l.productVariantId)?.id ??
                undefined,
            }
          : {}),
      }));

    if (!from || !to) {
      setSubmitError(
        isRequest
          ? "Choose where the stock comes from."
          : "Choose where the stock goes.",
      );
      return;
    }
    if (!items.length) {
      setSubmitError("Add at least one item.");
      return;
    }

    setSubmitError(null);
    setIsSubmitting(true);

    try {
      if (isRequest) {
        await axios.post("/api/inventory/transfers/requests", {
          fromLocationId: from.locationId,
          toLocationId: to.locationId,
          notes: notes.trim() || undefined,
          items,
        });
      } else {
        const payload: CreateTransferPayload = {
          fromLocationId: from.locationId,
          toLocationId: to.locationId,
          reference: reference.trim() || undefined,
          notes: notes.trim() || undefined,
          items,
        };
        await axios.post("/api/inventory/transfers", payload);
      }

      queryClient.invalidateQueries({ queryKey: ["inventory"] });
      saved.leave(() => router.push(TRANSFERS_HREF));
    } catch (err: any) {
      const data = err?.response?.data;
      const msg =
        data?.error?.message ?? data?.message ?? "Something went wrong.";
      setSubmitError(Array.isArray(msg) ? msg.join(" | ") : String(msg));
      toast.error(isRequest ? "Request not sent" : "Transfer not created");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) return <Loading />;

  // One location is enough when the person has another store to send to.
  if (activeLocations.length + elsewhere.length < 2) {
    return (
      <div className="space-y-6 max-w-3xl">
        <BackButton href={TRANSFERS_HREF} label="Back to transfers" />
        <EmptyState
          icon={<ArrowLeftRight />}
          title="Add another location first"
          description="A transfer moves stock between two locations. Add a second one to start."
          primaryAction={{
            label: "Add a location",
            href: "/settings/locations/new",
          }}
        />
      </div>
    );
  }

  const itemCount = lines.length;

  return (
    <div className="space-y-6 max-w-3xl">
      <BackButton href={TRANSFERS_HREF} label="Back to transfers" />

      <div className="flex items-start justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-xl font-semibold">
            {isRequest ? "Request stock" : "New transfer"}
          </h1>
          {seeded ? (
            <p className="text-sm text-muted-foreground">
              {suggestions.data?.length
                ? "Filled in from Rebalance Suggestions. Change anything before you create it."
                : "Rebalance Suggestions has nothing to move on this route now."}
            </p>
          ) : null}
        </div>

        <Button
          type="button"
          variant="clean"
          onClick={() => setPickerOpen(true)}
          disabled={!from}
          className="shrink-0"
        >
          + Add item
        </Button>
      </div>

      <form onSubmit={onSubmit} className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label className="text-sm font-medium">From</label>
            <Select
              value={from?.locationId ?? ""}
              onValueChange={(v) => {
                const next = fromOptions.find((l) => l.locationId === v);
                // Items are the origin store's products: another store's
                // origin starts the list again.
                if (from && next && next.storeId !== from.storeId) {
                  setLines([]);
                }
                setPicks({});
                setFromLocationId(v);
                if (!isRequest && v === toLocationId) setToLocationId("");
              }}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Select origin" />
              </SelectTrigger>
              <SelectContent>
                <PlaceOptions
                  places={fromOptions}
                  withStores={elsewhere.length > 0}
                />
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-medium">To</label>
            <Select
              value={to?.locationId ?? ""}
              onValueChange={(v) => {
                setPicks({});
                setToLocationId(v);
                if (isRequest && v === fromLocationId) setFromLocationId("");
              }}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Select destination" />
              </SelectTrigger>
              <SelectContent>
                <PlaceOptions
                  places={toOptions}
                  withStores={elsewhere.length > 0}
                />
              </SelectContent>
            </Select>
          </div>

          {!isRequest && (
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Reference</label>
              <Input
                value={reference}
                onChange={(e) => setReference(e.target.value)}
                placeholder="e.g. TRF-2025-0001"
              />
            </div>
          )}

          <div className="space-y-1.5">
            <label className="text-sm font-medium">Notes</label>
            <Input
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional note…"
            />
          </div>
        </div>

        {lines.length === 0 ? (
          <div className="rounded-md border border-dashed p-6 text-center text-sm text-muted-foreground">
            {isRequest
              ? `No items yet. Use Add item to pick what you need from ${from?.name ?? "the other location"}.`
              : `No items yet. Use Add item to pick what to move from ${from?.name ?? "the origin"}.`}
          </div>
        ) : (
          <div className="space-y-3">
            {/* Column headers */}
            <div className="grid grid-cols-12 gap-2 px-1">
              <div className="md:col-span-9 col-span-6 text-xs text-muted-foreground">
                Variant
              </div>
              <div className="md:col-span-3 col-span-6 text-xs text-muted-foreground ml-3">
                Qty
              </div>
            </div>

            {lines.map((line, idx) => {
              const picked = picks[line.productVariantId];
              const matched = matchOf(line.productVariantId);
              return (
                <div key={line.productVariantId} className="space-y-1">
                  <TransferLineRow
                    line={line}
                    onQuantityChange={(quantity) => setLine(idx, { quantity })}
                    onRemove={() => removeLine(idx)}
                  />
                  {crossStore && destination && (
                    <DestinationLine
                      storeName={destination.storeName ?? "the other store"}
                      variant={picked ?? matched}
                      how={picked ? null : matched?.how}
                      pending={matchQuery.isFetching}
                      onPick={() => setMatchFor(line.productVariantId)}
                    />
                  )}
                </div>
              );
            })}
          </div>
        )}

        {submitError && (
          <div className="rounded-md border border-red-200 bg-red-50 p-3 space-y-1">
            {submitError.split(" | ").map((line, i) => (
              <p key={i} className="text-xs text-red-600">
                {line.trim()}
              </p>
            ))}
          </div>
        )}

        <FormActionBar>
          <Button
            type="submit"
            isLoading={isSubmitting}
            busyLabel={isRequest ? "Sending" : "Creating"}
            doneLabel={isRequest ? "Sent" : "Created"}
            isDone={saved.isDone}
          >
            {isRequest ? "Send request" : "Create transfer"}
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => router.push(TRANSFERS_HREF)}
            disabled={isSubmitting}
          >
            Cancel
          </Button>
          <span className="text-sm text-muted-foreground">
            {itemCount} item{itemCount !== 1 ? "s" : ""}
          </span>
        </FormActionBar>
      </form>

      {crossStore && to && (
        <VariantPickerSheet
          storeId={to.storeId}
          locationId={to.locationId}
          open={!!matchFor}
          onClose={() => setMatchFor(null)}
          title={`Match in ${to.storeName ?? "the other store"}`}
          description={`The ${to.storeName ?? "other store"} product this line becomes. Saved for the next transfer too.`}
          requireStock={false}
          submitLabel="Use this"
          onSubmit={(items) => {
            const p = items[0];
            if (matchFor && p) {
              setPicks((prev) => ({
                ...prev,
                [matchFor]: {
                  id: p.variantId,
                  productId: "",
                  productName: p.productName ?? null,
                  title: p.title ?? null,
                  sku: p.sku ?? null,
                  productStatus: null,
                },
              }));
            }
            setMatchFor(null);
          }}
        />
      )}

      {from && (
        <VariantPickerSheet
          storeId={from.storeId || activeStoreId}
          locationId={from.locationId}
          open={pickerOpen}
          onClose={() => setPickerOpen(false)}
          title={isRequest ? "Add items to request" : "Add transfer items"}
          description={`Stock shown is what's available at ${from.name}.`}
          requireStock={false}
          disableOutOfStock
          submitLabel="Add"
          onSubmit={handlePickItems}
        />
      )}
    </div>
  );
}

/** Places grouped by store, this store's first, as the pickers list them. */
function groupByStore(places: TransferPlace[]) {
  const groups: {
    storeId: string;
    storeName: string | null;
    places: TransferPlace[];
  }[] = [];
  for (const p of places) {
    const g = groups.find((x) => x.storeId === p.storeId);
    if (g) g.places.push(p);
    else
      groups.push({ storeId: p.storeId, storeName: p.storeName, places: [p] });
  }
  return groups;
}

/**
 * A location picker's options. When the person has other stores, every
 * location says its store, here and in the closed picker, and a list
 * with several stores gets a heading per store: stores often share
 * location names (Lekki in both LSA Home and Serene).
 */
function PlaceOptions({
  places,
  withStores,
}: {
  places: TransferPlace[];
  /** The person has other stores: say the store on both pickers. */
  withStores: boolean;
}) {
  const groups = groupByStore(places);
  const item = (l: TransferPlace, withStore: boolean) => (
    <SelectItem key={l.locationId} value={l.locationId}>
      {l.name}
      {l.type === "warehouse" ? " (Warehouse)" : ""}
      {withStore && l.storeName ? (
        <span className="text-muted-foreground"> · {l.storeName}</span>
      ) : null}
    </SelectItem>
  );
  if (groups.length <= 1) {
    return <>{places.map((l) => item(l, withStores))}</>;
  }
  return (
    <>
      {groups.map((g) => (
        <SelectGroup key={g.storeId}>
          <SelectLabel>{g.storeName ?? "Another store"}</SelectLabel>
          {g.places.map((l) => item(l, true))}
        </SelectGroup>
      ))}
    </>
  );
}
