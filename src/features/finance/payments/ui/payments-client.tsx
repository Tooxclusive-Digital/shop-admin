"use client";

import { Wallet } from "lucide-react";
import { useState } from "react";
import type { PaginationState } from "@tanstack/react-table";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useDebounceValue } from "@/shared/hooks/use-debounce";
import Loading from "@/shared/ui/loading";
import {
  ListLocationFilter,
  useListLocation,
} from "@/features/location-access/list-location-filter";
import PageHeader from "@/shared/ui/page-header";
import { paymentColumns } from "./payment-columns";
import { useFormatMoney } from "@/shared/utils/format-money";
import {
  useGetPaymentsPage,
  useGetPendingOrderPaymentsForReview,
} from "../hooks/use-payments";
import {
  useGeneratePaymentReceiptPdf,
  useSendPaymentReceiptEmail,
} from "../hooks/use-payment-receipt";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { DataTable } from "@/shared/ui/data-table";
import { PaymentsMobileRow } from "./payments-mobile-row";
import { EmptyState } from "@/shared/ui/empty-state";
import { FilterChips, type FilterChip } from "@/shared/ui/filter-chips";
import { PendingOrderPaymentsReviewClient } from "./pending-order-payments-review-client";

type PaymentsTab = "all" | "pending-review";

export function PaymentsClient() {
  const router = useRouter();
  const { data: session } = useSession();
  const { activeStoreId } = useStoreScope();
  const axios = useAxiosAuth();
  const { money } = useFormatMoney();

  const [tab, setTab] = useState<PaymentsTab>("all");

  const [search, setSearch] = useState("");
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 100,
  });
  const debouncedSearch = useDebounceValue(search, 400);
  const resetPage = () =>
    setPagination((p) => (p.pageIndex === 0 ? p : { ...p, pageIndex: 0 }));

  // Server-driven: one page at a time; search runs on the backend (order #,
  // invoice #, reference, customer) so it covers every payment.
  const loc = useListLocation();
  const changeLocation = (v: string) => {
    loc.setValue(v);
    resetPage();
  };

  const q = debouncedSearch.trim() || undefined;
  const { data, isLoading } = useGetPaymentsPage(
    {
      storeId: activeStoreId,
      locationId: loc.locationId,
      q,
      limit: pagination.pageSize,
      offset: pagination.pageIndex * pagination.pageSize,
    },
    session,
    axios,
  );
  const payments = data?.rows ?? [];
  const totalCount = data?.count ?? 0;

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

  const receiptEmail = useSendPaymentReceiptEmail(axios);
  const [emailLoadingId, setEmailLoadingId] = useState<string | null>(null);

  const onEmailReceipt = async (paymentId: string) => {
    try {
      setEmailLoadingId(paymentId);
      await receiptEmail.mutateAsync(paymentId);
    } finally {
      setEmailLoadingId(null);
    }
  };

  if (isLoading) return <Loading />;

  // A search with no matches still shows the table (and its search box).
  if (!q && totalCount === 0 && pendingReview.length === 0) {
    return (
      <div className="space-y-4">
        <PageHeader
          title="Payments"
          titleAddon={
            <ListLocationFilter
              value={loc.value}
              onChange={changeLocation}
              locations={loc.locations}
            />
          }
        />

        <EmptyState
          icon={<Wallet />}
          title="No payments yet"
          description="Once a customer pays an invoice or an order gets settled, the payment will be recorded here — with a receipt you can pull up any time."
          secondaryAction={{ label: "Go to Invoices", href: "/sales/invoices" }}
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
        titleAddon={
          <ListLocationFilter
            value={loc.value}
            onChange={changeLocation}
            locations={loc.locations}
          />
        }
      />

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
          !q && totalCount === 0 ? (
            <EmptyState
              icon={<Wallet />}
              title="No payments yet"
              description="Once a customer pays an invoice or an order gets settled, the payment will be recorded here — with a receipt you can pull up any time."
            />
          ) : (
            <DataTable
              columns={paymentColumns(money, {
                onReceipt,
                receiptLoadingId,
                onEmailReceipt,
                emailLoadingId,
                payments, // 👈 pass rows so allZoho check works
              })}
              data={payments}
              serverPagination={{
                rowCount: totalCount,
                pagination,
                onPaginationChange: setPagination,
              }}
              serverSearch={{
                value: search,
                onChange: (value) => {
                  resetPage();
                  setSearch(value);
                },
                placeholder:
                  "Search by customer, order #, invoice #, reference...",
              }}
              emptyState={{
                title: "No matching payments",
                description:
                  "Try a different order #, invoice #, reference or name.",
              }}
              mobileRow={PaymentsMobileRow}
              // What it paid for: the order, else the invoice.
              onRowClick={(p) =>
                router.push(
                  p.orderId
                    ? `/sales/orders/${p.orderId}`
                    : `/sales/invoices/${p.invoiceId}`,
                )
              }
              canClickRow={(p) => !!(p.orderId || p.invoiceId)}
              tableMeta={{
                onReceipt,
                receiptLoadingId,
                onEmailReceipt,
                emailLoadingId,
              }}
            />
          )
        ) : (
          <PendingOrderPaymentsReviewClient />
        )}
      </div>
    </div>
  );
}
