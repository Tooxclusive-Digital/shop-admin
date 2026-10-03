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
import { Separator } from "@/shared/ui/separator";
import { Textarea } from "@/shared/ui/textarea";
import { Button } from "@/shared/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { format } from "date-fns";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { SiZoho } from "react-icons/si";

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
import { RefreshCcw } from "lucide-react";
import { useZohoEnabled } from "@/features/settings/integrations/zoho/hooks/use-zoho-enbled";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { DownloadQuotePdfButton } from "./download-quote-pdf";
import { useAuthPermissions } from "@/lib/auth/use-permissions";
import { useQuotePermissions } from "../hooks/use-quote-permissions";
import {
  getQuoteStatusLabel,
  getQuoteStatusVariant,
} from "@/shared/lib/status-variants";

function StatusBadge({ status }: { status: QuoteStatus }) {
  return (
    <Badge variant={getQuoteStatusVariant(status)}>
      {getQuoteStatusLabel(status)}
    </Badge>
  );
}

// Keyed by `${quoteId}:${initialValue}` from the parent so local state is
// seeded fresh whenever the underlying quote's paymentTerms changes,
// without needing an effect to re-sync it after the fact.
function PaymentTermsEditor({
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
    <div className="space-y-1.5">
      <div className="text-xs text-muted-foreground">Payment terms</div>
      <p className="text-xs text-muted-foreground">
        Shown on the quote PDF, e.g. deposit or payment schedule.
      </p>
      {canUpdate ? (
        <Textarea
          value={paymentTerms}
          onChange={(e) => setPaymentTerms(e.target.value)}
          onBlur={handleSave}
          placeholder="e.g. 50% deposit required, balance due 7 days before delivery"
          className="text-sm"
          rows={2}
        />
      ) : (
        <div className="text-sm whitespace-pre-wrap">{initialValue || "—"}</div>
      )}
    </div>
  );
}

// A quote sent from the storefront carries only what the shopper typed; linking it to a customer record ties it to their history.
function QuoteCustomer({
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

  return (
    <div>
      <div className="text-xs text-muted-foreground">Customer</div>
      <div className="text-sm font-medium">{quote.customerName}</div>
      <div className="text-xs">{quote.customerEmail}</div>
      {quote.customerId && (
        <Link
          href={`/customers/${quote.customerId}`}
          className="text-xs text-primary hover:underline"
        >
          View customer
        </Link>
      )}
      {canEdit && (
        <div className="mt-3 max-w-[240px]">
          <AdminCustomerCombobox
            storeId={quote.storeId}
            value={quote.customerId ?? ""}
            onChange={() => undefined}
            onSelectCustomer={handleSelect}
            placeholder={
              quote.customerId ? "Change customer" : "Link a customer"
            }
            disabled={updateQuote.isPending}
            allowAddNew
          />
        </div>
      )}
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
    <section className="space-y-8">
      <BackButton href="/sales/rfqs" label="Back to quotes" />
      <PageHeader
        title={`Quote ${quote.quoteNumber ?? quote.id.slice(0, 8)}`}
        description="Quote request details and actions."
        tooltip="Move the status along as you work: In progress while you're on it, Converted once it becomes an order or invoice, Archived to tuck it away. Download the PDF to send a formal quote."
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

      {/* Quote summary — full-width band */}
      <div className="border-b pb-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-base font-semibold">Quote summary</p>
            <p className="text-xs">
              {quote.zohoEstimateNumber
                ? `Zoho Estimate #${quote.zohoEstimateNumber}`
                : "Not sent to Zoho"}
            </p>
          </div>
          <StatusBadge status={quote.status} />
        </div>

        <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          <QuoteCustomer
            quote={quote}
            canEdit={canUpdate && !convertedOrderId}
            updateQuote={updateQuote}
          />

          <div>
            <div className="text-xs text-muted-foreground">Created</div>
            <div className="text-sm">
              {format(new Date(quote.createdAt), "PPp")}
            </div>
          </div>

          <div>
            <div className="text-xs text-muted-foreground">Updated</div>
            <div className="text-sm">
              {format(new Date(quote.updatedAt), "PPp")}
            </div>
          </div>

          {!convertedOrderId && canUpdate && (
            <div className="space-y-2">
              <div className="text-xs text-muted-foreground">
                Update status
              </div>

              <Select
                value={quote.status}
                onValueChange={(v) =>
                  updateStatus.mutate({
                    id: quote.id,
                    status: v as QuoteStatus,
                  })
                }
                disabled={updateStatus.isPending}
              >
                <SelectTrigger className="w-full max-w-[200px]">
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>

                <SelectContent>
                  <SelectItem value="new">New</SelectItem>
                  <SelectItem value="in_progress">In progress</SelectItem>
                  <SelectItem value="converted">Converted</SelectItem>
                  <SelectItem value="archived">Archived</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}
        </div>

        {(quote.customerNote || !convertedOrderId) && (
          <div className="mt-6 grid gap-6 sm:grid-cols-2">
            {quote.customerNote ? (
              <div>
                <Separator className="mb-4" />
                <div className="text-xs text-muted-foreground">
                  Customer note
                </div>
                <div className="text-sm whitespace-pre-wrap">
                  {quote.customerNote}
                </div>
              </div>
            ) : null}

            {!convertedOrderId && (
              <div>
                <Separator className="mb-4" />
                <PaymentTermsEditor
                  key={`${quote.id}:${quote.paymentTerms ?? ""}`}
                  quoteId={quote.id}
                  initialValue={quote.paymentTerms}
                  canUpdate={canUpdate}
                  updateQuote={updateQuote}
                />
              </div>
            )}
          </div>
        )}
      </div>

      {/* Item table — full width below the summary */}
      <QuoteItemsTable
        quote={quote}
        items={quote?.items ?? []}
        canEdit={canUpdate && !convertedOrderId}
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
