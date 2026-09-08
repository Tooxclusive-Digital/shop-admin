/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/shared/ui/button";
import { Badge } from "@/shared/ui/badge";
import { Input } from "@/shared/ui/input";
import { Checkbox } from "@/shared/ui/checkbox";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/shared/ui/form";
import {
  CreateAddressPayload,
  CustomerAddress,
  CustomerDetail,
} from "../types/admin-customer.type";
import {
  CustomerAddressFormValues,
  customerAddressSchema,
} from "../schema/customer.schema";
import { useCreateMutation } from "@/shared/hooks/use-create-mutation";
import { H4 } from "@/shared/ui/typography";
import { FaEdit } from "react-icons/fa";
import { useUpdateMutation } from "@/shared/hooks/use-update-mutation";
import {
  CountrySelect,
  StatesSelector,
  RegionsInput,
  hasStatesData,
  countryNameFromCode,
  countryCodeFromName,
} from "@/shared/ui/country-state-select";
import { useAuthPermissions } from "@/lib/auth/use-permissions";
import { useCustomerPermissions } from "../hooks/use-customer-permissions";

export type UpdateAddressPayload = Partial<CreateAddressPayload>;

type Props = {
  customer: CustomerDetail;
};

function asText(v: string | null | undefined) {
  return v?.trim() ? v : "";
}

export function CustomerAddressesCard({ customer }: Props) {
  // The simple case is one address, or none — and there the form *is* the
  // section: prefilled when there is something to change, blank when there
  // is not. Only a customer with several needs a read view to pick from.
  const simple = (customer.addresses ?? []).length <= 1;
  const [sheetOpen, setSheetOpen] = useState(simple);
  const formRef = useRef<HTMLFormElement>(null);
  const openedByUser = useRef(false);
  const [mode, setMode] = useState<"create" | "edit">("create");
  const { permissions } = useAuthPermissions();
  const { canUpdate } = useCustomerPermissions(permissions);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [serverError, setServerError] = useState("");

  const addresses = customer.addresses || [];

  const form = useForm<CustomerAddressFormValues>({
    resolver: zodResolver(customerAddressSchema),
    defaultValues: {
      label: "",
      addressee: "",
      companyName: "",
      firstName: "",
      lastName: "",
      line1: "",
      line2: "",
      city: "",
      state: "",
      postalCode: "",
      country: "",
      countryCode: "",
      phone: "",
      isDefaultBilling: false,
      isDefaultShipping: false,
    },
  });

  const openCreate = () => {
    openedByUser.current = true;
    setMode("create");
    setEditingId(null);
    setServerError("");
    form.reset({
      label: "",
      firstName: "",
      lastName: "",
      addressee: "",
      companyName: "",
      line1: "",
      line2: "",
      city: "",
      state: "",
      postalCode: "",
      country: "",
      countryCode: "",
      phone: "",
      isDefaultBilling: false,
      isDefaultShipping: false,
    });
    setSheetOpen(true);
  };

  const openEdit = (addr: CustomerAddress, byUser = false) => {
    if (byUser) openedByUser.current = true;
    setMode("edit");
    setEditingId(addr.id);
    setServerError("");
    const country = asText(addr.country);
    form.reset({
      label: asText(addr.label),
      firstName: asText(addr.firstName),
      lastName: asText(addr.lastName),
      addressee: asText(addr.addressee),
      companyName: asText(addr.companyName),
      line1: asText(addr.line1),
      line2: asText(addr.line2),
      city: asText(addr.city),
      state: asText(addr.state),
      postalCode: asText(addr.postalCode),
      country,
      // Best-effort: only resolves if the stored name matches a real
      // country name exactly (true for anything saved after this fix).
      // Older/free-typed values just leave the picker unset — merchant
      // re-selects once, same as any other legacy-data mismatch here.
      countryCode: countryCodeFromName(country) ?? "",
      phone: asText(addr.phone),
      isDefaultBilling: !!addr.isDefaultBilling,
      isDefaultShipping: !!addr.isDefaultShipping,
    });
    setSheetOpen(true);
  };

  const createAddress = useCreateMutation({
    endpoint: `/api/admin/customers/${customer.id}/addresses`,
    successMessage: "Address created successfully.",
    refetchKey: "admin customers detail",
  });

  const updateAddress = useUpdateMutation({
    endpoint: editingId
      ? `/api/admin/customers/${customer.id}/addresses/${editingId}`
      : "",
    successMessage: "Address updated successfully.",
    refetchKey: "admin customers detail",
  });

  const submit = async (values: CustomerAddressFormValues) => {
    setServerError("");
    const payload: CreateAddressPayload = {
      label: values.label?.trim() || undefined,
      addressee: values.addressee?.trim() || undefined,
      companyName: values.companyName?.trim() || undefined,
      firstName: values.firstName?.trim() || undefined,
      lastName: values.lastName?.trim() || undefined,
      line1: values.line1.trim(),
      line2: values.line2?.trim() || undefined,
      city: values.city?.trim() || undefined,
      state: values.state?.trim() || undefined,
      postalCode: values.postalCode?.trim() || undefined,
      country: values.country?.trim() || undefined,
      phone: values.phone?.trim() || undefined,
      isDefaultBilling: !!values.isDefaultBilling,
      isDefaultShipping: !!values.isDefaultShipping,
    };
    if (mode === "create") {
      await createAddress(payload, setServerError, undefined, () =>
        setSheetOpen(false),
      );
    } else if (editingId) {
      await updateAddress(payload, setServerError, () => setSheetOpen(false));
    }
  };

  // Prefill from the one address there is, so the form opens on the real
  // values rather than blank fields the merchant has to retype. Keyed on
  // the address id: a different customer, or an address arriving after
  // the first render, re-seeds it.
  const soleAddress = simple ? addresses[0] : undefined;
  useEffect(() => {
    if (soleAddress) openEdit(soleAddress);
    // openEdit is stable enough for this — it only reads setState setters.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [soleAddress?.id]);

  // Only when the merchant opened it themselves. Scrolling on mount would
  // yank the page past the customer's own details.
  useEffect(() => {
    if (sheetOpen && openedByUser.current) {
      formRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [sheetOpen]);

  return (
    <>
      <div className="space-y-4">
        <section className="flex flex-row items-start justify-between gap-4">
          <div>
            <H4 className="text-lg">Addresses</H4>
            <div className="mt-1 text-sm text-muted-foreground">
              {simple
                ? "Where invoices and deliveries should go."
                : "Billing and shipping addresses for this customer."}
            </div>
          </div>
          {canUpdate && !simple && (
            <Button onClick={openCreate}>Add address</Button>
          )}
        </section>

        {simple ? null : addresses.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No addresses yet. Add one so invoices and deliveries know where to
            go.
          </p>
        ) : (
          /* One address reads as plain rows, like the details above it —
             a card drawn around a single address is a box around nothing.
             Two or more get columns, because at that point a merchant is
             comparing billing against shipping. */
          <div
            className={
              addresses.length > 1
                ? "grid gap-x-10 gap-y-8 lg:grid-cols-2"
                : "space-y-8"
            }
          >
            {addresses.map((a) => (
              <div key={a.id} className="space-y-2">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 flex-wrap items-center gap-2">
                    <span className="truncate text-sm font-semibold">
                      {a.label || "Address"}
                    </span>
                    {a.isDefaultBilling && (
                      <Badge variant="secondary" className="h-5 text-[11px]">
                        Billing
                      </Badge>
                    )}
                    {a.isDefaultShipping && (
                      <Badge className="h-5 text-[11px]">Shipping</Badge>
                    )}
                  </div>
                  {canUpdate && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-7 shrink-0 px-2"
                      onClick={() => openEdit(a, true)}
                      aria-label={`Edit ${a.label || "address"}`}
                    >
                      <FaEdit className="size-3.5" />
                    </Button>
                  )}
                </div>

                {/* Labels in a column so the eye has one edge to travel
                    down, matching the form that edits them. */}
                <dl className="text-sm">
                  {(a.addressee || a.firstName || a.lastName) && (
                    <Row label="Attention">
                      {a.addressee ??
                        [a.firstName, a.lastName].filter(Boolean).join(" ")}
                    </Row>
                  )}
                  {a.companyName && <Row label="Company">{a.companyName}</Row>}
                  <Row label="Address">
                    {[a.line1, a.line2].filter(Boolean).join(", ") || "—"}
                  </Row>
                  {(a.city || a.state || a.postalCode) && (
                    <Row label="City / State">
                      {[a.city, a.state?.replace(/_/g, " "), a.postalCode]
                        .filter(Boolean)
                        .join(", ")}
                    </Row>
                  )}
                  {a.country && <Row label="Country">{a.country}</Row>}
                  {a.phone && <Row label="Phone">{a.phone}</Row>}
                </dl>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* The form opens in place, under the addresses it belongs to,
          rather than in a panel over them — a merchant editing an address
          is usually checking it against the other one. It is a sibling of
          the heading block, not a child, so the gap is set here. */}
      {sheetOpen ? (
        <Form {...form}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void form.handleSubmit(submit)();
            }}
            ref={formRef}
            className="mt-6 max-w-3xl space-y-4"
          >
            {/* No heading in the simple case: the section's own heading is
                right above it, and two would just repeat each other. */}
            {simple ? null : (
              <h3 className="text-sm font-semibold">
                {mode === "create" ? "Add address" : "Edit address"}
              </h3>
            )}

            <div className="space-y-3">
              {serverError && (
                <div className="rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
                  {serverError}
                </div>
              )}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <FormField
                  control={form.control}
                  name="label"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Label</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g. Home, Office" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="phone"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Phone</FormLabel>
                      <FormControl>
                        <Input placeholder="+234..." {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <FormField
                  control={form.control}
                  name="addressee"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Addressee</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="e.g. Procurement Manager"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="companyName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Company name</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g. Acme Corporation" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <FormField
                  control={form.control}
                  name="firstName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>First name</FormLabel>
                      <FormControl>
                        <Input placeholder="Jane" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="lastName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Last name</FormLabel>
                      <FormControl>
                        <Input placeholder="Doe" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="line1"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Address line 1 *</FormLabel>
                    <FormControl>
                      <Input placeholder="123 Street" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="line2"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Address line 2</FormLabel>
                    <FormControl>
                      <Input placeholder="Apt, suite, etc." {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <FormField
                  control={form.control}
                  name="countryCode"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Country</FormLabel>
                      <CountrySelect
                        value={field.value || undefined}
                        onChange={(code) => {
                          field.onChange(code ?? "");
                          form.setValue(
                            "country",
                            countryNameFromCode(code) ?? "",
                          );
                          // Switching country invalidates any previously
                          // picked state from a different country's list.
                          form.setValue("state", "");
                        }}
                      />
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="postalCode"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Postal code</FormLabel>
                      <FormControl>
                        <Input {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <FormField
                  control={form.control}
                  name="city"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>City</FormLabel>
                      <FormControl>
                        <Input {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="state"
                  render={({ field }) => {
                    const countryCode = form.watch("countryCode");
                    return (
                      <FormItem>
                        <FormLabel>State</FormLabel>
                        {countryCode && hasStatesData(countryCode) ? (
                          <StatesSelector
                            countryCode={countryCode}
                            value={field.value ? [field.value] : []}
                            onChange={(v) => field.onChange(v[0] ?? "")}
                            singleSelect
                          />
                        ) : (
                          <RegionsInput
                            value={field.value ? [field.value] : []}
                            onChange={(v) => field.onChange(v[0] ?? "")}
                            singleSelect
                            placeholder="e.g. Lagos"
                          />
                        )}
                        <FormMessage />
                      </FormItem>
                    );
                  }}
                />
              </div>

              <div className="flex items-center gap-6 pt-2">
                <FormField
                  control={form.control}
                  name="isDefaultShipping"
                  render={({ field }) => (
                    <FormItem className="flex items-center gap-2 space-y-0">
                      <FormControl>
                        <Checkbox
                          checked={!!field.value}
                          onCheckedChange={(v) => field.onChange(!!v)}
                        />
                      </FormControl>
                      <FormLabel className="text-sm font-normal">
                        Default shipping
                      </FormLabel>
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="isDefaultBilling"
                  render={({ field }) => (
                    <FormItem className="flex items-center gap-2 space-y-0">
                      <FormControl>
                        <Checkbox
                          checked={!!field.value}
                          onCheckedChange={(v) => field.onChange(!!v)}
                        />
                      </FormControl>
                      <FormLabel className="text-sm font-normal">
                        Default billing
                      </FormLabel>
                    </FormItem>
                  )}
                />
              </div>
            </div>

            <div className="flex items-center gap-3 border-t pt-4">
              <Button type="submit" size="sm">
                {mode === "create" ? "Add address" : "Save changes"}
              </Button>
              {/* Nothing to cancel back to when the form is the whole
                  section — closing it would leave an empty heading. */}
              {simple ? null : (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setSheetOpen(false)}
                >
                  Cancel
                </Button>
              )}
            </div>
          </form>
        </Form>
      ) : null}
    </>
  );
}

/** One labelled line of an address. */
function Row({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-start gap-3 py-1.5">
      <dt className="w-28 shrink-0 text-muted-foreground">{label}</dt>
      <dd className="min-w-0 font-medium">{children}</dd>
    </div>
  );
}
