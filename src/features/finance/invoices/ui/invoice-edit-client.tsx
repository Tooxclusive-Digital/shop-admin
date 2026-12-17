/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { useSession } from "next-auth/react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import Loading from "@/shared/ui/loading";
import PageHeader from "@/shared/ui/page-header";
import { Button } from "@/shared/ui/button";
import { Badge } from "@/shared/ui/badge";
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/ui/popover";
import { Calendar } from "@/shared/ui/calendar";
import { format } from "date-fns";
import { CalendarIcon, Check, Loader2, Save } from "lucide-react";
import { useGetInvoiceWithLines, useIssueInvoice } from "../hooks/use-invoices";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { useUpdateInvoiceDraft } from "../hooks/use-invoices";
import { useGetTaxes } from "@/features/settings/tax-settings/hooks/use-taxes";
import { InvoiceLineItemsTable } from "./invoice-line-items";
import { DownloadInvoicePdfButton } from "./download-invoice-pdf-button";
import { ShareInvoiceLinkButton } from "./share-invoice-link-button";
import { RecordPaymentSheet } from "./record-payment-modal";
import { IssueInvoiceSheet } from "./issue-invoice-sheet";
import { InvoiceNotesField } from "./invoice-notes-field";
import { InvoicePaymentsAccordion } from "../../payments/ui/invoice-payments-accordion";
import { BackButton } from "@/shared/ui/back-button";
import { useAuthPermissions } from "@/lib/auth/use-permissions";
import { useBillingPermissions } from "../../hooks/use-billing-permissions";
import type { Invoice } from "../types/invoice.type";
import Link from "next/link";
import { minorToMajor } from "../schema/invoice.schema";
import { useFormatMoney } from "@/shared/utils/format-money";
import {
  getInvoiceStatusLabel,
  getInvoiceStatusVariant,
  statusBar,
} from "@/shared/lib/status-variants";

// The backend stores the address as one line; older snapshots carry its parts.
function addressText(address: unknown): string {
  if (!address) return "";
  if (typeof address === "string") return address;
  const a = address as Record<string, string | undefined>;
  return [a.line1, a.line2, a.city, a.state, a.postalCode, a.country]
    .filter(Boolean)
    .join(", ");
}

function BillTo({ snapshot }: { snapshot: Invoice["customerSnapshot"] }) {
  const name =
    snapshot?.name && snapshot.name !== "Customer" ? snapshot.name : null;
  const address = addressText(snapshot?.address);
  const hasIdentity = !!(name || snapshot?.email || snapshot?.phone);

  return (
    <div>
      <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
        Bill to
      </div>
      {hasIdentity ? (
        <div className="mt-2 space-y-1 text-sm">
          <div className="text-base font-semibold">
            {name || snapshot?.companyName || "—"}
          </div>
          {/* Same rule as the PDF: the company only when it isn't the name. */}
          {name &&
            snapshot?.companyName?.trim() &&
            snapshot.companyName.trim().toLowerCase() !==
              name.trim().toLowerCase() && (
              <div className="text-muted-foreground">
                {snapshot.companyName}
              </div>
            )}
          {snapshot?.attention && (
            <div className="text-muted-foreground">
              Attn: {snapshot.attention}
            </div>
          )}
          {address && <div className="text-muted-foreground">{address}</div>}
          {(snapshot?.email || snapshot?.phone) && (
            <div className="flex flex-wrap gap-x-2 text-muted-foreground">
              {snapshot?.email && <span>{snapshot.email}</span>}
              {snapshot?.email && snapshot?.phone && <span aria-hidden>·</span>}
              {snapshot?.phone && <span>{snapshot.phone}</span>}
            </div>
          )}
          {snapshot?.taxId && (
            <div className="text-muted-foreground">
              Tax ID: {snapshot.taxId}
            </div>
          )}
        </div>
      ) : (
        <p className="mt-2 text-sm text-muted-foreground">
          No customer on this invoice.
        </p>
      )}
    </div>
  );
}

// A line of the invoice's details, set out like the top-right of a printed invoice.
function MetaRow({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="grid grid-cols-[96px_minmax(0,1fr)] items-center gap-4 py-2">
      <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
        {label}
      </dt>
      <dd className="text-sm tabular-nums">{children}</dd>
    </div>
  );
}

// Editable on a draft; issued invoices show the date as text.
function DateValue({
  value,
  editable,
  disabled,
  onChange,
  placeholder = "—",
}: {
  value: Date | null;
  editable: boolean;
  disabled?: boolean;
  onChange: (d: Date | null) => void;
  placeholder?: string;
}) {
  if (!editable) {
    return value ? (
      <>{format(value, "d MMM yyyy")}</>
    ) : (
      <span className="text-muted-foreground">{placeholder}</span>
    );
  }

  return (
    <Popover>
      <PopoverTrigger asChild disabled={disabled}>
        <Button
          variant="outline"
          className="h-9 w-full max-w-[200px] justify-between"
          disabled={disabled}
        >
          <span className="truncate">
            {value ? format(value, "d MMM yyyy") : placeholder}
          </span>
          <CalendarIcon className="h-4 w-4 opacity-60" />
        </Button>
      </PopoverTrigger>

      <PopoverContent className="p-0" align="end">
        <Calendar
          mode="single"
          selected={value ?? undefined}
          onSelect={(d) => onChange(d ?? null)}
        />
        <div className="p-2 flex justify-end">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onChange(null)}
            disabled={disabled}
          >
            Clear
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}

export function InvoiceEditClient({ invoiceId }: { invoiceId: string }) {
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const { activeStoreId } = useStoreScope();
  const { permissions } = useAuthPermissions();
  const { canUpdateDraft, canIssue, canRecordPayment } =
    useBillingPermissions(permissions);
  const [open, setOpen] = useState(false);
  const [issueSheetOpen, setIssueSheetOpen] = useState(false);
  const { money } = useFormatMoney();

  const [invoiceDate, setInvoiceDate] = useState<Date | null>(null);
  const [dueDate, setDueDate] = useState<Date | null>(null);

  const { data, isLoading } = useGetInvoiceWithLines(invoiceId, session, axios);
  const updateDraft = useUpdateInvoiceDraft(session, axios);
  const issue = useIssueInvoice(session, axios);

  // Taxes for per-line selector
  const { data: taxes = [] } = useGetTaxes(
    { active: true, storeId: activeStoreId },
    session,
    axios,
  );

  const inv = data?.invoice as any;
  const lines = (data?.lines ?? []) as any[];
  const creditedInvoice = (data as any)?.creditedInvoice as
    | { id: string; number: string | null }
    | null
    | undefined;
  const creditNotes = ((data as any)?.creditNotes ?? []) as {
    id: string;
    number: string | null;
    totalMinor: number;
  }[];

  if (isLoading || !inv) return <Loading />;

  const isDraft = inv.status === "draft";
  // A credit note corrects an issued invoice (a return or refund): never
  // paid, never edited.
  const isCreditNote = inv.type === "credit_note";
  const settledAs =
    inv.meta?.settlement === "refund"
      ? "Refunded"
      : inv.meta?.settlement === "store_credit"
        ? "Store credit"
        : inv.meta?.settlement === "exchange"
          ? `Exchange${inv.meta?.exchangeOrderNumber ? ` (${inv.meta.exchangeOrderNumber})` : ""}`
          : null;

  const initialInvoiceDate: Date | null = (() => {
    const v = inv.invoiceDate ?? inv.issuedAt ?? inv.createdAt ?? null;
    return v ? new Date(v) : null;
  })();

  const initialDueDate: Date | null = (() => {
    const v = inv.dueAt ?? null;
    return v ? new Date(v) : null;
  })();

  const resolvedInvoiceDate = invoiceDate ?? initialInvoiceDate;
  const resolvedDueDate = dueDate ?? initialDueDate;

  const hasHeaderEdits = invoiceDate !== null || dueDate !== null;

  const saveHeaderDates = async () => {
    const toISO = (d: Date | null) => (d ? d.toISOString() : null);

    await updateDraft.mutateAsync({
      invoiceId,
      input: {
        issuedAt: toISO(resolvedInvoiceDate),
        dueAt: toISO(resolvedDueDate),
      },
    });

    setInvoiceDate(null);
    setDueDate(null);
  };

  return (
    <div className="space-y-6">
      <BackButton href="/sales/invoices" label="Back to invoices" />
      <PageHeader
        title={
          isCreditNote
            ? `Credit note ${inv.number ?? ""}`.trim()
            : inv.number
              ? `Invoice ${inv.number}`
              : "Invoice"
        }
      >
        <div className="flex gap-2">
          {isDraft ? (
            <>
              {canUpdateDraft && (
                <Button
                  variant="clean"
                  onClick={saveHeaderDates}
                  disabled={updateDraft.isPending || !hasHeaderEdits}
                >
                  {updateDraft.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Save className="h-4 w-4" />
                  )}
                  <span className="ml-2">Save</span>
                </Button>
              )}

              {canIssue && (
                <Button
                  onClick={() => setIssueSheetOpen(true)}
                  disabled={issue.isPending}
                >
                  <Check className="h-4 w-4" />
                  <span className="ml-2">Issue invoice</span>
                </Button>
              )}
            </>
          ) : (
            inv.status !== "void" && (
              <div className="flex gap-2">
                {inv.balanceMinor > 0 &&
                  !inv.zohoOrganizationId &&
                  canRecordPayment && (
                    <Button onClick={() => setOpen(true)}>
                      Record payment
                    </Button>
                  )}
                <DownloadInvoicePdfButton
                  invoiceId={invoiceId}
                  session={session}
                  axios={axios}
                  storeId={activeStoreId}
                  invoiceStatus={inv.status}
                />
              </div>
            )
          )}
        </div>
      </PageHeader>

      <div>
        {/* Invoice-style header: who it's billed to on the left, the
            invoice's own details on the right. Runs to the edges of the
            content area, which pads px-3, sm:px-5. */}
        {/* Its top edge in the status colour: paid, part-paid, waiting. */}
        <div
          data-tour="invoice-document"
          className={cn(
            "-mx-3 grid gap-8 border-y border-t-[3px] bg-muted/30 px-3 py-6 sm:-mx-5 sm:px-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,420px)]",
            statusBar(getInvoiceStatusVariant(inv.status)),
          )}
        >
          <BillTo snapshot={inv.customerSnapshot} />

          <dl className="divide-y lg:border-l lg:pl-8">
            <MetaRow label="Invoice">
              <span className="font-medium">{inv.number ?? "Draft"}</span>
            </MetaRow>
            {inv.meta?.orderNumber && (
              <MetaRow label="Order">
                {inv.orderId ? (
                  <Link
                    href={`/sales/orders/${inv.orderId}`}
                    className="text-primary hover:underline"
                  >
                    {inv.meta.orderNumber}
                  </Link>
                ) : (
                  inv.meta.orderNumber
                )}
              </MetaRow>
            )}
            <MetaRow label="Date">
              <DateValue
                value={resolvedInvoiceDate}
                editable={isDraft && canUpdateDraft}
                disabled={updateDraft.isPending}
                onChange={(d) => setInvoiceDate(d)}
              />
            </MetaRow>
            <MetaRow label="Due">
              <DateValue
                value={resolvedDueDate}
                editable={isDraft && canUpdateDraft}
                disabled={updateDraft.isPending}
                onChange={(d) => setDueDate(d)}
                placeholder="No due date"
              />
            </MetaRow>
            <MetaRow label="Status">
              <Badge variant={getInvoiceStatusVariant(inv.status)}>
                {getInvoiceStatusLabel(inv.status)}
              </Badge>
            </MetaRow>
            {isCreditNote ? (
              <>
                {creditedInvoice && (
                  <MetaRow label="Credits">
                    <Link
                      href={`/sales/invoices/${creditedInvoice.id}`}
                      className="font-medium text-primary hover:underline"
                    >
                      Invoice {creditedInvoice.number ?? ""}
                    </Link>
                  </MetaRow>
                )}
                {settledAs && <MetaRow label="Settled">{settledAs}</MetaRow>}
              </>
            ) : (
              !isDraft && (
                <MetaRow label="Balance">
                  <span className="font-semibold">
                    {money(minorToMajor(inv.balanceMinor), inv.currency)}
                  </span>
                </MetaRow>
              )
            )}
            {!isCreditNote && creditNotes.length > 0 && (
              <MetaRow label="Credited">
                <span className="flex flex-wrap gap-x-3 gap-y-1">
                  {creditNotes.map((n) => (
                    <Link
                      key={n.id}
                      href={`/sales/invoices/${n.id}`}
                      className="text-primary hover:underline"
                    >
                      {n.number} ({money(minorToMajor(n.totalMinor), inv.currency)})
                    </Link>
                  ))}
                </span>
              </MetaRow>
            )}
          </dl>
        </div>

        {isDraft && hasHeaderEdits && (
          <p className="pt-3 text-sm text-muted-foreground">
            Date changes are saved when you press Save.
          </p>
        )}

        {inv.paidMinor > 0 && !isDraft && (
          <div data-tour="invoice-payments" className="pt-6">
            <InvoicePaymentsAccordion
              invoiceId={invoiceId}
              summaryOnlyConfirmed={false}
              compact
              className="mb-0"
            />
          </div>
        )}

        <div className="py-6">
          <InvoiceLineItemsTable
            invoiceId={invoiceId}
            inv={inv}
            lines={lines}
            taxes={taxes}
            isDraft={isDraft}
            canEdit={canUpdateDraft}
          />
        </div>

        <div className="max-w-2xl pb-6">
          <InvoiceNotesField
            key={`${invoiceId}:${inv.meta?.notes ?? ""}`}
            invoiceId={invoiceId}
            initialValue={inv.meta?.notes ?? null}
            canEdit={canUpdateDraft && inv.status !== "void"}
            axios={axios}
          />
        </div>
      </div>

      <RecordPaymentSheet
        open={open}
        onClose={() => setOpen(false)}
        invoiceId={invoiceId}
        currency={inv.currency}
        defaultAmountMinor={inv.balanceMinor}
        customerId={inv.customerId}
        storeId={inv.storeId}
      />

      <IssueInvoiceSheet
        open={issueSheetOpen}
        onOpenChange={setIssueSheetOpen}
        isLoading={issue.isPending}
        storeId={activeStoreId}
        onConfirm={async (bankAccountId) => {
          await issue.mutateAsync({ invoiceId, input: { bankAccountId } });
          setIssueSheetOpen(false);
        }}
      />
    </div>
  );
}
