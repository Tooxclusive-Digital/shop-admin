"use client";

import { useState } from "react";
import { useSession } from "next-auth/react";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import { Textarea } from "@/shared/ui/textarea";
import { Skeleton } from "@/shared/ui/skeleton";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import {
  useBookingLocation,
  useUpsertBookingLocation,
} from "../hooks/use-booking-location";
import type { BookingLocation } from "../types/booking-location.type";

type FormState = {
  addressLine: string;
  city: string;
  region: string;
  postalCode: string;
  country: string;
  directions: string;
};

const EMPTY: FormState = {
  addressLine: "",
  city: "",
  region: "",
  postalCode: "",
  country: "",
  directions: "",
};

/**
 * The address bookings take place at.
 *
 * One form rather than a list: every merchant so far works from a single
 * place, and managing a collection — naming each, marking a default — is
 * overhead for one row. It goes on the calendar invite the client
 * receives, which is the whole reason it is collected.
 */
function LocationFields({ data }: { data: BookingLocation | null }) {
  const { activeStoreId } = useStoreScope();
  const upsert = useUpsertBookingLocation(activeStoreId);

  // Seeded from the saved location via a key on the wrapper rather than
  // an effect: setting state inside one triggers a second render pass,
  // which this codebase lints against.
  const [form, setForm] = useState<FormState>(() =>
    data
      ? {
          addressLine: data.addressLine ?? "",
          city: data.city ?? "",
          region: data.region ?? "",
          postalCode: data.postalCode ?? "",
          country: data.country ?? "",
          directions: data.directions ?? "",
        }
      : EMPTY,
  );

  const set = (k: keyof FormState) => (v: string) =>
    setForm((f) => ({ ...f, [k]: v }));

  return (
    <form
      className="max-w-xl space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        upsert.mutate(form);
      }}
    >
      <div className="space-y-1.5">
        <Label htmlFor="addressLine">Street address</Label>
        <Input
          id="addressLine"
          value={form.addressLine}
          onChange={(e) => set("addressLine")(e.target.value)}
          placeholder="12 High Street"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="city">City</Label>
          <Input
            id="city"
            value={form.city}
            onChange={(e) => set("city")(e.target.value)}
            placeholder="Lagos"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="region">County or state</Label>
          <Input
            id="region"
            value={form.region}
            onChange={(e) => set("region")(e.target.value)}
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="postalCode">Postcode</Label>
          <Input
            id="postalCode"
            value={form.postalCode}
            onChange={(e) => set("postalCode")(e.target.value)}
            placeholder="100001"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="country">Country</Label>
          <Input
            id="country"
            value={form.country}
            onChange={(e) => set("country")(e.target.value.toUpperCase())}
            placeholder="NG"
            maxLength={2}
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="directions">Arrival notes</Label>
        <Textarea
          id="directions"
          value={form.directions}
          onChange={(e) => set("directions")(e.target.value)}
          placeholder="Ring the bell on arrival. Parking available on site."
          rows={3}
        />
        <p className="text-xs text-muted-foreground">
          Shown to clients on their booking confirmation.
        </p>
      </div>

      <Button type="submit" disabled={upsert.isPending}>
        {upsert.isPending ? "Saving…" : "Save location"}
      </Button>
    </form>
  );
}

/**
 * Waits for the saved location before mounting the fields, then keys the
 * form on it so the inputs initialise from real values rather than being
 * patched afterwards.
 */
export function BookingLocationForm() {
  const { data: session } = useSession();
  const { activeStoreId } = useStoreScope();
  const { data, isPending } = useBookingLocation(session, activeStoreId);

  if (!activeStoreId) return null;

  if (isPending) {
    return (
      <div className="max-w-xl space-y-4">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-10 w-full" />
        ))}
      </div>
    );
  }

  return <LocationFields key={data?.id ?? "new"} data={data ?? null} />;
}
