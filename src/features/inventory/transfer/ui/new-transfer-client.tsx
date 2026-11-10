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
import { FormActionBar } from "@/shared/ui/form-action-bar";
import { Input } from "@/shared/ui/input";
import Loading from "@/shared/ui/loading";
import { EmptyState } from "@/shared/ui/empty-state";
import {
  Select,
  SelectContent,
  SelectItem,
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
import type { CreateTransferPayload } from "../hooks/use-transfers";
import { TransferLineRow, type TransferLine } from "./transfer-line-row";

// A fixed destination, not router.back(): opened from a link or a new
// tab, history back would leave the admin entirely.
const TRANSFERS_HREF = "/inventory/transfers";

type Props = {
  /** The origin to start on, e.g. the inventory tab it was opened from. */
  initialFromLocationId?: string;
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
  mode = "send",
}: Props) {
  const isRequest = mode === "request";
  const router = useRouter();
  const axios = useAxiosAuth();
  const { activeStoreId } = useStoreScope();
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
  const [toLocationId, setToLocationId] = useState("");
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

  const mySide = pickMine(isRequest ? toLocationId : fromLocationId);
  const otherOptions = activeLocations.filter(
    (l) => l.locationId !== mySide?.locationId,
  );
  const otherSide = otherOptions.find(
    (l) => l.locationId === (isRequest ? fromLocationId : toLocationId),
  );
  const from = isRequest ? otherSide : mySide;
  const to = isRequest ? mySide : otherSide;
  const fromOptions = isRequest ? otherOptions : mine;
  const toOptions = isRequest ? mine : otherOptions;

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

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const items = lines
      .filter((l) => l.productVariantId && Number(l.quantity) > 0)
      .map((l) => ({
        productVariantId: l.productVariantId,
        quantity: Number(l.quantity),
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

      toast.success(isRequest ? "Request sent" : "Transfer created");
      queryClient.invalidateQueries({ queryKey: ["inventory"] });
      router.push(TRANSFERS_HREF);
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

  if (activeLocations.length < 2) {
    return (
      <div className="space-y-6 max-w-3xl">
        <BackButton href={TRANSFERS_HREF} label="Back to transfers" />
        <EmptyState
          icon={<ArrowLeftRight />}
          title="Add another location first"
          description="A transfer moves stock between two of this store's locations. Add a second one to start."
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
        <h1 className="text-xl font-semibold">
          {isRequest ? "Request stock" : "New transfer"}
        </h1>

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
                setFromLocationId(v);
                if (!isRequest && v === toLocationId) setToLocationId("");
              }}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Select origin" />
              </SelectTrigger>
              <SelectContent>
                {fromOptions.map((l) => (
                  <SelectItem key={l.locationId} value={l.locationId}>
                    {l.name}
                    {l.type === "warehouse" ? " (Warehouse)" : ""}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-medium">To</label>
            <Select
              value={to?.locationId ?? ""}
              onValueChange={(v) => {
                setToLocationId(v);
                if (isRequest && v === fromLocationId) setFromLocationId("");
              }}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Select destination" />
              </SelectTrigger>
              <SelectContent>
                {toOptions.map((l) => (
                  <SelectItem key={l.locationId} value={l.locationId}>
                    {l.name}
                    {l.type === "warehouse" ? " (Warehouse)" : ""}
                  </SelectItem>
                ))}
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

            {lines.map((line, idx) => (
              <TransferLineRow
                key={line.productVariantId}
                line={line}
                onQuantityChange={(quantity) => setLine(idx, { quantity })}
                onRemove={() => removeLine(idx)}
              />
            ))}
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
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting
              ? isRequest
                ? "Sending…"
                : "Creating…"
              : isRequest
                ? "Send request"
                : "Create transfer"}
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

      {from && (
        <VariantPickerSheet
          storeId={activeStoreId}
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
