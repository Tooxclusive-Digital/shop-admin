"use client";

import { useState } from "react";
import { useSession } from "next-auth/react";
import { Button } from "@/shared/ui/button";
import { useDone } from "@/shared/hooks/use-done";
import { Input } from "@/shared/ui/input";
import { FormActionBar } from "@/shared/ui/form-action-bar";
import {
  SettingsGroup,
  SettingsHint,
  SettingsLabel,
} from "@/shared/ui/settings-group";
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
  const saved = useDone();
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
      onSubmit={(e) => {
        e.preventDefault();
        upsert.mutate(form, { onSuccess: () => saved.show() });
      }}
    >
      <BookingLocationGroup>
        <div className="col-span-full grid gap-2">
          <SettingsLabel htmlFor="addressLine">Street address</SettingsLabel>
          <Input
            id="addressLine"
            value={form.addressLine}
            onChange={(e) => set("addressLine")(e.target.value)}
            placeholder="12 High Street"
          />
        </div>

        <div className="grid gap-2">
          <SettingsLabel htmlFor="city">City</SettingsLabel>
          <Input
            id="city"
            value={form.city}
            onChange={(e) => set("city")(e.target.value)}
            placeholder="Lagos"
          />
        </div>
        <div className="grid gap-2">
          <SettingsLabel htmlFor="region">County or state</SettingsLabel>
          <Input
            id="region"
            value={form.region}
            onChange={(e) => set("region")(e.target.value)}
          />
        </div>

        <div className="grid gap-2">
          <SettingsLabel htmlFor="postalCode">Postcode</SettingsLabel>
          <Input
            id="postalCode"
            value={form.postalCode}
            onChange={(e) => set("postalCode")(e.target.value)}
            placeholder="100001"
          />
        </div>
        <div className="grid gap-2">
          <SettingsLabel htmlFor="country">Country</SettingsLabel>
          <Input
            id="country"
            value={form.country}
            onChange={(e) => set("country")(e.target.value.toUpperCase())}
            placeholder="NG"
            maxLength={2}
          />
          <SettingsHint>Two letters, like NG or GB.</SettingsHint>
        </div>

        <div className="col-span-full grid gap-2">
          <SettingsLabel htmlFor="directions">Arrival notes</SettingsLabel>
          <Textarea
            id="directions"
            value={form.directions}
            onChange={(e) => set("directions")(e.target.value)}
            placeholder="Ring the bell on arrival. Parking available on site."
            rows={3}
          />
          <SettingsHint>
            Customers see this on their booking confirmation.
          </SettingsHint>
        </div>
      </BookingLocationGroup>

      <FormActionBar>
        <Button
          type="submit"
          isLoading={upsert.isPending}
          busyLabel="Saving"
          doneLabel="Saved"
          isDone={saved.isDone}
        >
          Save location
        </Button>
      </FormActionBar>
    </form>
  );
}

function BookingLocationGroup({ children }: { children: React.ReactNode }) {
  return (
    <SettingsGroup
      title="Where bookings happen"
      description="On the calendar invite customers receive, and on your booking theme's Visit page."
    >
      {children}
    </SettingsGroup>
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
      <BookingLocationGroup>
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-10 w-full" />
        ))}
      </BookingLocationGroup>
    );
  }

  return <LocationFields key={activeStoreId} data={data ?? null} />;
}
