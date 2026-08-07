/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useState } from "react";
import { useSession } from "next-auth/react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import Loading from "@/shared/ui/loading";
import PageHeader from "@/shared/ui/page-header";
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
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { SiZoho } from "react-icons/si";

import type { QuoteStatus } from "../types/quote.type";
import {
  useGetQuote,
  useRemoveQuoteItems,
  useUpdateQuote,
  useUpdateQuoteItems,
  useUpdateQuoteStatus,
} from "../hooks/use-quotes";
import { useConvertQuoteToOrder } from "../hooks/use-convert-quote-to-order";
import { useSendQuoteToZoho } from "../hooks/use-send-quote-to-zoho";
import { ConvertQuoteToOrderModal } from "./convert-quote-to-order-modal";
import { QuoteItemsCard } from "./quote-items-card";
import { AddQuoteItemsSheet } from "./add-quote-items";
import { EditQuoteItemPriceSheet } from "./edit-quote-item-price-sheet";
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

export default function QuoteDetailsClient({ quoteId }: { quoteId: string }) {
  const { data: session, status: authStatus } = useSession();
  const axios = useAxiosAuth();
  const router = useRouter();
  const { activeStoreId } = useStoreScope();
  const { data, isLoading } = useGetQuote(session, axios, quoteId);
  const updateStatus = useUpdateQuoteStatus(session, axios);
  const convert = useConvertQuoteToOrder(session, axios);
  const sendToZoho = useSendQuoteToZoho(session, axios);
  const updateItems = useUpdateQuoteItems(session, axios);
  const removeItems = useRemoveQuoteItems(session, axios);
  const updateQuote = useUpdateQuote(session, axios);
  const { isEnabled: zohoEnabled } = useZohoEnabled(activeStoreId);
  const [convertOpen, setConvertOpen] = useState(false);
  const [addItemsOpen, setAddItemsOpen] = useState(false);
  const [editPriceItem, setEditPriceItem] = useState<{
    itemId: string;
    itemName: string;
    unitPrice: number | null;
  } | null>(null);
  const { permissions } = useAuthPermissions();
  const { canUpdate } = useQuotePermissions(permissions);

  if (authStatus === "loading" || isLoading) return <Loading />;
  if (!data) return null;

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
      <PageHeader
        title={`Quote ${quote.quoteNumber ?? quote.id.slice(0, 8)}`}
        description="Quote request details and actions."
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
            {canUpdate && (
              <Button variant="clean" onClick={() => setAddItemsOpen(true)}>
                Add Item
              </Button>
            )}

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

      <div className="grid gap-6 lg:grid-cols-12 lg:gap-10">
        {/* LEFT */}
        <div className="lg:col-span-4">
          <div className="space-y-10">
            <div className="flex flex-row items-start justify-between gap-4">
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

            <div className="space-y-6">
              <div>
                <div className="text-xs text-muted-foreground">Customer</div>
                <div className="text-sm font-medium">{quote.customerName}</div>
                <div className="text-xs">{quote.customerEmail}</div>
              </div>

              {/* Single column from lg up: the sidebar is only 4/12 wide and
                  the full date format wraps badly side-by-side. */}
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-1">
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
              </div>

              {quote.customerNote ? (
                <>
                  <Separator />
                  <div>
                    <div className="text-xs text-muted-foreground">
                      Customer note
                    </div>
                    <div className="text-sm whitespace-pre-wrap">
                      {quote.customerNote}
                    </div>
                  </div>
                </>
              ) : null}

              {!convertedOrderId && (
                <>
                  <Separator />
                  <PaymentTermsEditor
                    key={`${quote.id}:${quote.paymentTerms ?? ""}`}
                    quoteId={quote.id}
                    initialValue={quote.paymentTerms}
                    canUpdate={canUpdate}
                    updateQuote={updateQuote}
                  />
                </>
              )}

              {!convertedOrderId && canUpdate && (
                <>
                  <Separator />

                  <div className="space-y-2">
                    <div className="text-sm text-muted-foreground">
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
                      <SelectTrigger className="w-[200px]">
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
                </>
              )}
            </div>
          </div>
          {/* Items */}
        </div>

        {/* RIGHT */}
        <div className="space-y-6 lg:col-span-8">
          <QuoteItemsCard
            currency="NGN"
            items={quote?.items ?? []}
            isUpdating={updateItems.isPending || removeItems.isPending}
            onChangeQuantity={(itemId, quantity) => {
              updateItems.mutate({
                quoteId,
                items: [{ itemId, quantity }],
              });
            }}
            onRemoveItem={(itemId) => {
              removeItems.mutate({
                quoteId,
                itemIds: [itemId],
              });
            }}
            onEditPrice={(item) => setEditPriceItem(item)}
            canEdit={canUpdate}
          />
        </div>
      </div>

      {editPriceItem && (
        <EditQuoteItemPriceSheet
          open={!!editPriceItem}
          onClose={() => setEditPriceItem(null)}
          itemName={editPriceItem.itemName}
          currentUnitPrice={editPriceItem.unitPrice}
          currency="NGN"
          isSaving={updateItems.isPending}
          onSubmit={async (unitPrice) => {
            await updateItems.mutateAsync({
              quoteId,
              // Field is named unitPriceMinor for wire compatibility but
              // carries naira — see the note in quote-items-card.
              items: [
                { itemId: editPriceItem.itemId, unitPriceMinor: unitPrice },
              ],
            });
          }}
        />
      )}

      <ConvertQuoteToOrderModal
        open={convertOpen}
        quoteId={quoteId}
        defaultCustomerId={data?.customerId ?? null}
        onClose={() => setConvertOpen(false)}
        onSubmit={handleConvert}
      />

      <AddQuoteItemsSheet
        open={addItemsOpen}
        onClose={() => setAddItemsOpen(false)}
        quoteId={quoteId}
      />
    </section>
  );
}
