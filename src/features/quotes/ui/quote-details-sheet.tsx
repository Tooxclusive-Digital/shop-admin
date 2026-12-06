"use client";

import { AppImage } from "@/shared/ui/app-image";
import { useState } from "react";
import { useSession } from "next-auth/react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { Button } from "@/shared/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/shared/ui/sheet";
import { Separator } from "@/shared/ui/separator";
import { Badge } from "@/shared/ui/badge";
import { ScrollArea } from "@/shared/ui/scroll-area";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import Loading from "@/shared/ui/loading";
import type { QuoteStatus } from "../types/quote.type";
import { useGetQuote, useUpdateQuoteStatus } from "../hooks/use-quotes";
import { format } from "date-fns";
import { ConvertQuoteToOrderModal } from "./convert-quote-to-order-modal";
import { useConvertQuoteToOrder } from "../hooks/use-convert-quote-to-order";
import { useRouter } from "next/navigation";
import { ConvertQuoteFormValues } from "../schema/convert-quote.schema";
import { useSendQuoteToZoho } from "../hooks/use-send-quote-to-zoho";
import { toast } from "sonner";
import { SiZoho } from "react-icons/si";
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

export function QuoteDetailsSheet({ quoteId }: { quoteId: string }) {
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const router = useRouter();

  const { data, isLoading } = useGetQuote(session, axios, quoteId);
  const updateStatus = useUpdateQuoteStatus(session, axios);

  const convert = useConvertQuoteToOrder(session, axios);

  const [convertOpen, setConvertOpen] = useState(false);

  const quote = data;
  const convertedOrderId = quote?.convertedOrderId ?? null;

  const handleConvert = async (values: ConvertQuoteFormValues) => {
    try {
      const res = await convert.mutateAsync({
        quoteId,
        payload: values,
      });

      setConvertOpen(false);

      // Navigate to the created order
      router.push(`/sales/orders/${res.orderId}`);
    } catch (e) {
      toast.error("Failed to create order", {
        description: e instanceof Error ? e.message : undefined,
      });
    }
  };

  const sendToZoho = useSendQuoteToZoho(session, axios);

  const handleSendToZoho = async () => {
    try {
      const res = await sendToZoho.mutateAsync({ quoteId });

      // Navigate to the created order
      router.push(`/sales/orders/${res.orderId}`);
    } catch (e) {
      // optional: toast.error((e as Error).message)
      toast.error((e as Error).message);
    }
  };

  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button size="sm" variant="outline">
          View
        </Button>
      </SheetTrigger>

      <SheetContent className="w-full sm:max-w-xl p-3 bg-card">
        <SheetHeader>
          <SheetTitle className="flex items-center justify-between gap-3 mt-4">
            <div className="flex items-center gap-2">
              <span>Quote Request</span>
              {quote ? <StatusBadge status={quote.status} /> : null}
            </div>

            <div className="flex items-center gap-2">
              {/* ✅ Send to Zoho button */}

              {/* ✅ Create/Open Order button */}
              {convertedOrderId ? (
                <Button
                  size="sm"
                  onClick={() =>
                    router.push(`/sales/orders/${convertedOrderId}`)
                  }
                >
                  Open Order
                </Button>
              ) : (
                <div className="flex gap-3">
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={handleSendToZoho}
                    disabled={
                      !quote ||
                      quote.status === "archived" ||
                      sendToZoho.isPending
                    }
                    className="flex items-center gap-2"
                    isLoading={sendToZoho.isPending}
                  >
                    <SiZoho className="h-4 w-4 size-3" color="red" />
                    {sendToZoho.isPending ? "Sending…" : "Send to Zoho"}
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => setConvertOpen(true)}
                    disabled={!quote || quote.status === "archived"}
                  >
                    Create Order
                  </Button>
                </div>
              )}
            </div>
          </SheetTitle>
        </SheetHeader>

        <Separator />

        {/* ✅ Convert modal */}
        <ConvertQuoteToOrderModal
          open={convertOpen}
          quoteId={quoteId}
          defaultCustomerId={quote?.customerId ?? null}
          deliveryFee={Number(quote?.shippingMinor ?? 0)}
          quoteStoreId={quote?.storeId ?? null}
          onClose={() => setConvertOpen(false)}
          onSubmit={handleConvert}
        />

        {isLoading || !quote ? (
          <div className="py-10">
            <Loading />
          </div>
        ) : (
          <ScrollArea className="h-[calc(100vh-140px)] pr-4">
            <div className="space-y-6">
              {/* Summary */}
              <div className="space-y-2">
                <div className="text-sm text-muted-foreground">Customer</div>
                <div className="font-medium">
                  {quote.customerEmail || quote.customerName}
                </div>

                <div className="grid grid-cols-2 gap-4 pt-2">
                  <div>
                    <div className="text-sm text-muted-foreground">Created</div>
                    <div className="text-sm">
                      {format(new Date(quote.createdAt), "PPp")}
                    </div>
                  </div>
                  <div>
                    <div className="text-sm text-muted-foreground">Updated</div>
                    <div className="text-sm">
                      {format(new Date(quote.updatedAt), "PPp")}
                    </div>
                  </div>
                </div>

                {quote.customerNote ? (
                  <div className="pt-2">
                    <div className="text-sm text-muted-foreground">
                      Customer note
                    </div>
                    <div className="text-sm whitespace-pre-wrap">
                      {quote.customerNote}
                    </div>
                  </div>
                ) : null}
              </div>

              {/* Status update */}
              <div className="space-y-2">
                <div className="text-sm text-muted-foreground">
                  Update status
                </div>
                {convertedOrderId ? null : (
                  <div className="flex items-center gap-2">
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

                    {updateStatus.isPending ? (
                      <span className="text-xs text-muted-foreground">
                        Saving…
                      </span>
                    ) : null}
                  </div>
                )}
              </div>

              <Separator />

              {/* Items */}
              <div className="space-y-3">
                <div className="font-medium">
                  Items ({quote.items?.length ?? 0})
                </div>

                <div className="space-y-3">
                  {(quote.items ?? []).map((it) => (
                    <div key={it.id} className="flex gap-3">
                      <div className="h-14 w-14 overflow-hidden shrink-0">
                        {it.imageUrl ? (
                          <AppImage
                            width={56}
                            height={56}
                            src={it.imageUrl}
                            alt={it.nameSnapshot}
                            className="h-full w-full object-cover"
                          />
                        ) : null}
                      </div>

                      <div className="flex-1">
                        <div className="font-medium leading-tight">
                          {it.nameSnapshot?.trim()}
                        </div>
                        {it.dimensions ? (
                          <div className="mt-0.5 text-[11px] text-muted-foreground">
                            {it.dimensions}
                          </div>
                        ) : null}
                        {it.lineNote ? (
                          <div className="mt-1 whitespace-pre-line text-xs text-muted-foreground">
                            {it.lineNote}
                          </div>
                        ) : null}

                        <div className="mt-1 flex items-center justify-between">
                          <div className="text-sm">
                            Qty:{" "}
                            <span className="font-medium">{it.quantity}</span>
                          </div>

                          {it.attributes ? (
                            <div className="flex flex-wrap gap-1 justify-end">
                              {Object.entries(it.attributes).map(([k, v]) => (
                                <Badge
                                  key={`${k}-${v}`}
                                  variant="secondary"
                                  className="text-xs"
                                >
                                  {k}: {v}
                                </Badge>
                              ))}
                            </div>
                          ) : null}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Convert action hint */}
              {!convertedOrderId ? (
                <div className="rounded-md bg-muted p-3 text-xs text-muted-foreground">
                  Tip: Use <span className="font-medium">Create Order</span> to
                  turn this quote into a draft manual/POS order and continue the
                  checkout flow.
                </div>
              ) : null}
            </div>
          </ScrollArea>
        )}
      </SheetContent>
    </Sheet>
  );
}
