/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useState } from "react";
import { useSession } from "next-auth/react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import Loading from "@/shared/ui/loading";
import { EmptyState } from "@/shared/ui/empty-state";
import { FaFileAlt } from "react-icons/fa";
import PageHeader from "@/shared/ui/page-header";
import { BackButton } from "@/shared/ui/back-button";
import { Badge } from "@/shared/ui/badge";
import { Textarea } from "@/shared/ui/textarea";
import { Button } from "@/shared/ui/button";
import { format } from "date-fns";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { SiZoho } from "react-icons/si";
import { cn } from "@/lib/utils";

import type { Quote, QuoteStatus } from "../types/quote.type";
import type { AdminCustomerRow } from "@/features/customers/types/admin-customer.type";
import { AdminCustomerCombobox } from "@/shared/ui/customer-combobox";
import { getApiErrorMessage } from "@/shared/lib/get-api-error-message";
import {
  useGetQuote,
  useUpdateQuote,
  useUpdateQuoteStatus,
} from "../hooks/use-quotes";
import { useConvertQuoteToOrder } from "../hooks/use-convert-quote-to-order";
import { useSendQuoteToZoho } from "../hooks/use-send-quote-to-zoho";
import { ConvertQuoteToOrderModal } from "./convert-quote-to-order-modal";
import { QuoteItemsTable } from "./quote-items-table";
import { QuoteDealLink } from "@/features/pipeline/ui/quote-deal-link";
import {
  ArrowRight,
  ChevronDown,
  RefreshCcw,
  Search,
  Send,
} from "lucide-react";
import { useZohoEnabled } from "@/features/settings/integrations/zoho/hooks/use-zoho-enbled";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { DownloadQuotePdfButton } from "./download-quote-pdf";
import { SendQuoteModal } from "./send-quote-modal";
import { useAuthPermissions } from "@/lib/auth/use-permissions";
import { useQuotePermissions } from "../hooks/use-quote-permissions";
import {
  getQuoteStatusLabel,
  getQuoteStatusVariant,
} from "@/shared/lib/status-variants";

const STATUSES: { value: QuoteStatus; label: string }[] = [
  { value: "new", label: "New" },
  { value: "in_progress", label: "In progress" },
  { value: "converted", label: "Converted" },
  { value: "archived", label: "Archived" },
];

function StatusBadge({ status }: { status: QuoteStatus }) {
  return (
    <Badge variant={getQuoteStatusVariant(status)}>
      {getQuoteStatusLabel(status)}
    </Badge>
  );
}

// One click moves the quote along, rather than opening a dropdown.
function StatusSwitcher({
  status,
  disabled,
  onChange,
}: {
  status: QuoteStatus;
  disabled: boolean;
  onChange: (status: QuoteStatus) => void;
}) {
  return (
    <div
      role="radiogroup"
      aria-label="Quote status"
      className="grid grid-cols-2 gap-0.5 rounded-md border bg-background p-0.5 sm:inline-flex sm:gap-0"
    >
      {STATUSES.map((s) => {
        const active = s.value === status;
        return (
          <button
            key={s.value}
            type="button"
            role="radio"
            aria-checked={active}
            disabled={disabled}
            onClick={() => !active && onChange(s.value)}
            className={cn(
              "whitespace-nowrap rounded px-3 py-1.5 text-xs font-medium transition-colors disabled:opacity-50",
              active
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {s.label}
          </button>
        );
      })}
    </div>
  );
}

// A line of the quote's details, set out like the top-right of a printed invoice.
function MetaRow({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="grid grid-cols-[80px_minmax(0,1fr)] items-center gap-4 py-2">
      <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
        {label}
      </dt>
      <dd className="text-sm tabular-nums">{children}</dd>
    </div>
  );
}

// Keyed by `${quoteId}:${initialValue}` from the parent so local state is
// seeded fresh whenever the underlying quote's paymentTerms changes,
// without needing an effect to re-sync it after the fact.
function PaymentTermsField({
  quoteId,
  initialValue,
  canUpdate,
  updateQuote,
}: {
  quoteId: string;
  initialValue: string | null;
  canUpdate: boolean;
  updateQuote: ReturnType<typeof useUpdateQuote>;
}) {
  const [paymentTerms, setPaymentTerms] = useState(initialValue ?? "");

  const handleSave = () => {
    const next = paymentTerms.trim() || null;
    if (next === (initialValue ?? null)) return;
    updateQuote.mutate({ id: quoteId, paymentTerms: next });
  };

  return (
    <div className="space-y-2">
      <div className="flex items-baseline justify-between gap-4">
        <div className="text-sm font-medium">Payment terms</div>
        <div className="text-xs text-muted-foreground">
          Printed on the quote PDF
        </div>
      </div>
      {canUpdate ? (
        <Textarea
          value={paymentTerms}
          onChange={(e) => setPaymentTerms(e.target.value)}
          onBlur={handleSave}
          placeholder="e.g. 50% deposit required, balance due 7 days before delivery"
          className="text-sm"
          rows={4}
        />
      ) : (
        <div className="text-sm whitespace-pre-wrap">{initialValue || "—"}</div>
      )}
    </div>
  );
}

// A quote sent from the storefront carries only what the shopper typed; linking it to a customer record ties it to their history.
function CustomerField({
  quote,
  canEdit,
  updateQuote,
}: {
  quote: Quote;
  canEdit: boolean;
  updateQuote: ReturnType<typeof useUpdateQuote>;
}) {
  const save = (
    payload: Parameters<typeof updateQuote.mutate>[0],
    done: string,
  ) =>
    updateQuote.mutate(payload, {
      onSuccess: () => toast.success(done),
      onError: (err) => toast.error(getApiErrorMessage(err)),
    });

  const handleSelect = (customer: AdminCustomerRow | null) => {
    if (!customer) {
      if (quote.customerId) {
        save({ id: quote.id, customerId: null }, "Customer unlinked");
      }
      return;
    }
    if (customer.id === quote.customerId) return;

    const name =
      customer.displayName ||
      [customer.firstName, customer.lastName].filter(Boolean).join(" ");
    save(
      {
        id: quote.id,
        customerId: customer.id,
        ...(name ? { customerName: name } : {}),
        ...(customer.email ? { customerEmail: customer.email } : {}),
      },
      `Quote linked to ${name || "customer"}`,
    );
  };

  const details = (
    <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
      <span className="text-muted-foreground">{quote.customerEmail}</span>
      {quote.customerId ? (
        <>
          <span aria-hidden className="text-muted-foreground">
            ·
          </span>
          <Link
            href={`/customers/${quote.customerId}`}
            className="inline-flex items-center gap-1 text-primary hover:underline"
          >
            View customer
            <ArrowRight className="size-3.5" />
          </Link>
        </>
      ) : (
        <span className="basis-full text-xs text-muted-foreground">
          Typed in by the customer, not linked to a customer record.
        </span>
      )}
    </div>
  );

  return (
    <div>
      <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
        Bill to
      </div>

      {canEdit && (
        <div className="mt-2 max-w-md">
          <AdminCustomerCombobox
            storeId={quote.storeId}
            value={quote.customerId ?? ""}
            onChange={() => undefined}
            onSelectCustomer={handleSelect}
            allowAddNew
            trigger={
              <button
                type="button"
                aria-label={
                  quote.customerId ? "Change customer" : "Link a customer"
                }
                disabled={updateQuote.isPending}
                className="flex h-10 w-full items-stretch overflow-hidden rounded-md border bg-background text-left text-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:opacity-50"
              >
                <span className="flex min-w-0 flex-1 items-center justify-between gap-2 px-3">
                  <span
                    className={
                      quote.customerId
                        ? "truncate"
                        : "truncate text-muted-foreground"
                    }
                  >
                    {quote.customerId
                      ? quote.customerName
                      : "Link a customer from your list"}
                  </span>
                  <ChevronDown className="size-4 shrink-0 opacity-50" />
                </span>
                <span className="flex w-10 shrink-0 items-center justify-center bg-primary text-primary-foreground">
                  <Search className="size-5" />
                </span>
              </button>
            }
          />
        </div>
      )}

      {!canEdit && (
        <div className="mt-2 text-sm font-medium">
          {quote.customerName || "—"}
        </div>
      )}
      {details}
    </div>
  );
}

export default function QuoteDetailsClient({ quoteId }: { quoteId: string }) {
  const { data: session, status: authStatus } = useSession();
  const axios = useAxiosAuth();
  const router = useRouter();
  const { activeStoreId } = useStoreScope();
  const { data, isLoading } = useGetQuote(session, axios, quoteId);
  const updateStatus = useUpdateQuoteStatus(session, axios);
  const convert = useConvertQuoteToOrder(session, axios);
  const sendToZoho = useSendQuoteToZoho(session, axios);
  const updateQuote = useUpdateQuote(session, axios);
  const { isEnabled: zohoEnabled } = useZohoEnabled(activeStoreId);
  const [convertOpen, setConvertOpen] = useState(false);
  const [sendOpen, setSendOpen] = useState(false);
  const { permissions } = useAuthPermissions();
  const { canUpdate } = useQuotePermissions(permissions);

  if (authStatus === "loading" || isLoading) return <Loading />;
  if (!data) {
    return (
      <EmptyState
        icon={<FaFileAlt />}
        title="Quote not found"
        description="This quote may have been deleted, or the link is no longer valid."
        primaryAction={{ label: "Back to quotes", href: "/sales/rfqs" }}
      />
    );
  }

  const quote = data;
  const convertedOrderId = quote?.convertedOrderId ?? null;
  const canEdit = canUpdate && !convertedOrderId;

  const handleConvert = async (values: any) => {
    try {
      const res = await convert.mutateAsync({
        quoteId,
        payload: values,
      });

      setConvertOpen(false);
      router.push(`/sales/orders/${res.orderId}`);
    } catch (e) {
      toast.error("Failed to create order", {
        description: e instanceof Error ? e.message : undefined,
      });
    }
  };

  const handleSendToZoho = async () => {
    try {
      await sendToZoho.mutateAsync({ quoteId });
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  return (
    <section className="space-y-6">
      <BackButton href="/sales/rfqs" label="Back to quotes" />
      <PageHeader
        title={`Quote ${quote.quoteNumber ?? quote.id.slice(0, 8)}`}
        description={`Requested ${format(new Date(quote.createdAt), "d MMM yyyy")} · Last updated ${format(new Date(quote.updatedAt), "d MMM yyyy, p")}`}
        tooltip="Move the status along as you work: In progress while you're on it, Converted once it becomes an order or invoice, Archived to tuck it away. Send the quote to email the PDF to the customer, or download it to send yourself."
      >
        {convertedOrderId ? (
          <div className="flex gap-3">
            <DownloadQuotePdfButton
              quoteId={quoteId}
              session={session}
              axios={axios}
            />
            <Button
              onClick={() => router.push(`/sales/orders/${convertedOrderId}`)}
            >
              Open Order
            </Button>
          </div>
        ) : (
          <div className="flex gap-3">
            <DownloadQuotePdfButton
              quoteId={quoteId}
              session={session}
              axios={axios}
            />

            {canUpdate && (
              <Button
                variant="secondary"
                onClick={() => setSendOpen(true)}
                disabled={quote.status === "archived"}
              >
                <Send />
                {quote.sentAt ? "Send again" : "Send to customer"}
              </Button>
            )}

            {zohoEnabled && canUpdate && (
              <Button
                variant="secondary"
                onClick={handleSendToZoho}
                disabled={quote.status === "archived" || sendToZoho.isPending}
                className="flex items-center gap-2"
              >
                {!quote.zohoEstimateId ? (
                  <div className="flex items-center gap-2">
                    <SiZoho className="text-green-500" />
                    {sendToZoho.isPending ? "Sending…" : "Send to Zoho"}
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <RefreshCcw
                      className={sendToZoho.isPending ? "animate-spin" : ""}
                    />
                    {sendToZoho.isPending ? "Syncing…" : "Sync to Zoho"}
                  </div>
                )}
              </Button>
            )}

            {canUpdate && (
              <Button
                onClick={() => setConvertOpen(true)}
                disabled={quote.status === "archived"}
              >
                Create Order
              </Button>
            )}
          </div>
        )}
      </PageHeader>
      <QuoteDealLink dealId={quote.dealId ?? null} />

      <div>
        {/* Invoice-style header: who it's for on the left, the quote's own
            details on the right. Runs to the edges of the content area,
            which pads px-3, sm:px-5. */}
        <div className="-mx-3 grid gap-8 border-y bg-muted/30 px-3 py-6 sm:-mx-5 sm:px-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,480px)]">
          <CustomerField
            quote={quote}
            canEdit={canEdit}
            updateQuote={updateQuote}
          />

          <dl className="divide-y lg:border-l lg:pl-8">
            <MetaRow label="Quote">
              <span className="font-medium">
                {quote.quoteNumber ?? quote.id.slice(0, 8)}
              </span>
            </MetaRow>
            <MetaRow label="Date">
              {format(new Date(quote.createdAt), "d MMM yyyy")}
            </MetaRow>
            <MetaRow label="Expires">
              {quote.expiresAt ? (
                format(new Date(quote.expiresAt), "d MMM yyyy")
              ) : (
                <span className="text-muted-foreground">No expiry</span>
              )}
            </MetaRow>
            <MetaRow label="Sent">
              {quote.sentAt ? (
                format(new Date(quote.sentAt), "d MMM yyyy, p")
              ) : (
                <span className="text-muted-foreground">Not sent</span>
              )}
            </MetaRow>
            {zohoEnabled && (
              <MetaRow label="Zoho">
                {quote.zohoEstimateNumber ? (
                  `Estimate #${quote.zohoEstimateNumber}`
                ) : (
                  <span className="text-muted-foreground">Not sent</span>
                )}
              </MetaRow>
            )}
            {convertedOrderId && (
              <MetaRow label="Order">
                <Link
                  href={`/sales/orders/${convertedOrderId}`}
                  className="text-primary hover:underline"
                >
                  Open order
                </Link>
              </MetaRow>
            )}
            <MetaRow label="Status">
              {canEdit ? (
                <StatusSwitcher
                  status={quote.status}
                  disabled={updateStatus.isPending}
                  onChange={(status) =>
                    updateStatus.mutate({ id: quote.id, status })
                  }
                />
              ) : (
                <StatusBadge status={quote.status} />
              )}
            </MetaRow>
          </dl>
        </div>

        {/* Items, with the customer's note and the terms beside the totals */}
        <div className="py-6">
          <QuoteItemsTable
            quote={quote}
            items={quote?.items ?? []}
            canEdit={canEdit}
            footer={
              <>
                {quote.customerNote && (
                  <div className="space-y-2">
                    <div className="text-sm font-medium">
                      Note from customer
                    </div>
                    <blockquote className="border-l-2 pl-3 text-sm whitespace-pre-wrap text-muted-foreground">
                      {quote.customerNote}
                    </blockquote>
                  </div>
                )}
                {!convertedOrderId && (
                  <PaymentTermsField
                    key={`${quote.id}:${quote.paymentTerms ?? ""}`}
                    quoteId={quote.id}
                    initialValue={quote.paymentTerms}
                    canUpdate={canUpdate}
                    updateQuote={updateQuote}
                  />
                )}
              </>
            }
          />
        </div>
      </div>

      <SendQuoteModal
        key={`${quote.id}:${quote.customerEmail}`}
        open={sendOpen}
        quoteId={quoteId}
        defaultEmail={quote.customerEmail ?? ""}
        onClose={() => setSendOpen(false)}
      />

      <ConvertQuoteToOrderModal
        open={convertOpen}
        quoteId={quoteId}
        defaultCustomerId={data?.customerId ?? null}
        onClose={() => setConvertOpen(false)}
        onSubmit={handleConvert}
      />
    </section>
  );
}
