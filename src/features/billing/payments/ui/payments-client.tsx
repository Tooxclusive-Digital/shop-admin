"use client";

import { useMemo, useState } from "react";
import { useSession } from "next-auth/react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import Loading from "@/shared/ui/loading";
import PageHeader from "@/shared/ui/page-header";
import { Button } from "@/shared/ui/button";
import { BiExport } from "react-icons/bi";
import { paymentColumns } from "./payment-columns";
import { useFormatMoney } from "@/shared/utils/format-money";
import {
  useGetPayments,
  useGetPendingOrderPaymentsForReview,
} from "../hooks/use-payments";
import { useGeneratePaymentReceiptPdf } from "../hooks/use-payment-receipt";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { DataTable } from "@/shared/ui/data-table";
import { PaymentsMobileRow } from "./payments-mobile-row";
import { EmptyState } from "@/shared/ui/empty-state";
import { FilterChips, type FilterChip } from "@/shared/ui/filter-chips";
import { PendingOrderPaymentsReviewClient } from "./pending-order-payments-review-client";
import { PaymentsExportModal } from "./payments-export-modal";

type PaymentsTab = "all" | "pending-review";

export function PaymentsClient() {
  const { data: session } = useSession();
  const { activeStoreId } = useStoreScope();
  const axios = useAxiosAuth();
  const { money } = useFormatMoney();

  const [tab, setTab] = useState<PaymentsTab>("all");
  const [exportOpen, setExportOpen] = useState(false);

  const params = useMemo(
    () => ({ limit: 50, offset: 0, storeId: activeStoreId }),
    [activeStoreId],
  );

  const { data: payments = [], isLoading } = useGetPayments(
    params,
    session,
    axios,
  );

  const { data: pendingReview = [] } = useGetPendingOrderPaymentsForReview(
    session,
    axios,
  );

  const receiptPdf = useGeneratePaymentReceiptPdf(axios);
  const [receiptLoadingId, setReceiptLoadingId] = useState<string | null>(null);

  const onReceipt = async (paymentId: string) => {
    try {
      setReceiptLoadingId(paymentId);
      await receiptPdf.mutateAsync(paymentId);
    } finally {
      setReceiptLoadingId(null);
    }
  };

  if (isLoading) return <Loading />;

  if (payments.length === 0 && pendingReview.length === 0) {
    return (
      <div className="space-y-4">
        <PageHeader
          title="Payments"
          description="View payments recorded against invoices and orders."
        />

        <EmptyState
          illustration={{ src: "/illustrations/dancing.svg", alt: "" }}
          title="No payments yet"
          description="Once a customer pays an invoice or an order gets settled, the payment will be recorded here — with a receipt you can pull up any time."
          secondaryAction={{ label: "Go to Invoices", href: "/sales/invoices" }}
        />

        <PaymentsExportModal
          open={exportOpen}
          onClose={() => setExportOpen(false)}
        />
      </div>
    );
  }

  const hasPendingReview = pendingReview.length > 0;
  // If the last pending payment gets confirmed while this tab is open, fall
  // back to "all" rather than leaving the review tab's own empty state
  // showing with no chips to get back out of it.
  const effectiveTab: PaymentsTab = hasPendingReview ? tab : "all";

  const chips: FilterChip<PaymentsTab>[] = [
    { value: "all", label: "All Payments" },
    {
      value: "pending-review",
      label: "Pending Bank Transfers",
      count: pendingReview.length,
      showZero: false,
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Payments"
        description="View payments recorded against invoices and orders."
      >
        <Button variant="secondary" onClick={() => setExportOpen(true)}>
          <BiExport className="mr-2" />
          Download statement
        </Button>
      </PageHeader>

      {hasPendingReview && (
        <div className="mt-10">
          <FilterChips<PaymentsTab>
            value={effectiveTab}
            onChange={setTab}
            chips={chips}
            wrap={false}
            scrollable
          />
        </div>
      )}
      <div className={hasPendingReview ? "mt-4" : "mt-10"}>
        {effectiveTab === "all" ? (
          payments.length === 0 ? (
            <EmptyState
              illustration={{ src: "/illustrations/dancing.svg", alt: "" }}
              title="No payments yet"
              description="Once a customer pays an invoice or an order gets settled, the payment will be recorded here — with a receipt you can pull up any time."
            />
          ) : (
            <DataTable
              columns={paymentColumns(money, {
                onReceipt,
                receiptLoadingId,
                payments, // 👈 pass rows so allZoho check works
              })}
              data={payments}
              mobileRow={PaymentsMobileRow}
              tableMeta={{
                onReceipt,
                receiptLoadingId,
              }}
            />
          )
        ) : (
          <PendingOrderPaymentsReviewClient />
        )}
      </div>

      <PaymentsExportModal
        open={exportOpen}
        onClose={() => setExportOpen(false)}
      />
    </div>
  );
}
