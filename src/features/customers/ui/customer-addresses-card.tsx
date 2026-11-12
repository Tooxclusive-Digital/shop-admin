"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/shared/ui/button";
import { Badge } from "@/shared/ui/badge";
import { Form } from "@/shared/ui/form";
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
import { countryCodeFromName } from "@/shared/ui/country-state-select";
import { AddressFields } from "./address-fields";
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
  const [sheetOpen, setSheetOpen] = useState(false);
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

  const openEdit = (addr: CustomerAddress) => {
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
    // An emptied field is sent as "" when editing, which the backend clears;
    // left out, it was ignored and the old value stayed. A new address just
    // leaves blanks out. The address's own name and company fields are no
    // longer asked for (the customer holds those), so they are left as they are.
    const optional = (v?: string) =>
      v?.trim() || (mode === "edit" ? "" : undefined);
    const payload: CreateAddressPayload = {
      label: optional(values.label),
      addressee: optional(values.addressee),
      line1: values.line1.trim(),
      line2: optional(values.line2),
      city: values.city?.trim() || undefined,
      state: optional(values.state),
      postalCode: optional(values.postalCode),
      country: values.country?.trim() || undefined,
      phone: optional(values.phone),
      isDefaultBilling: !!values.isDefaultBilling,
      isDefaultShipping: !!values.isDefaultShipping,
    };
    const done = () => setSheetOpen(false);

    if (mode === "create") {
      await createAddress(payload, setServerError, undefined, done);
    } else if (editingId) {
      await updateAddress(payload, setServerError, done);
    }
  };


  return (
    <>
      <div className="space-y-4">
        <section className="flex flex-row items-start justify-between gap-4">
          <div>
            <H4 className="text-lg">Addresses</H4>
            <div className="mt-1 text-sm text-muted-foreground">
              Where invoices and deliveries should go.
            </div>
          </div>
          {canUpdate &&
            (sheetOpen ? (
              <Button variant="outline" onClick={() => setSheetOpen(false)}>
                Hide form
              </Button>
            ) : (
              <Button variant="outline" onClick={openCreate}>
                Add address
              </Button>
            ))}
        </section>

        {addresses.length === 0 ? (
          <p className="text-sm text-muted-foreground">No address yet.</p>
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
            {/* The one being edited shows as the form below, not twice. */}
            {addresses
              .filter(
                (a) => !(sheetOpen && mode === "edit" && a.id === editingId),
              )
              .map((a) => (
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
                      className="h-7 shrink-0 gap-1.5 px-2"
                      onClick={() => openEdit(a)}
                      aria-label={`Edit ${a.label || "address"}`}
                    >
                      <FaEdit className="size-3.5" />
                      Edit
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

      {/* Hidden until Add address or Edit asks for it, so the section
          reads as the customer's addresses, not a form to fill in. */}
      {sheetOpen ? (
        <Form {...form}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void form.handleSubmit(submit)();
            }}
            className="mt-6 space-y-4 border-t pt-6"
          >
            <h3 className="text-sm font-semibold">
              {mode === "create" ? "Add address" : "Edit address"}
            </h3>
            {serverError && (
              <div className="rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
                {serverError}
              </div>
            )}
            <AddressFields form={form} phoneName="phone" />
            <div className="flex items-center gap-3 border-t pt-4">
              <Button
                type="submit"
                size="sm"
                isLoading={form.formState.isSubmitting}
              >
                {mode === "create" ? "Add address" : "Save changes"}
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setSheetOpen(false)}
              >
                Cancel
              </Button>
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
