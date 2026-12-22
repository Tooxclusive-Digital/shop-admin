// features/subscriptions/components/billing-history.tsx
"use client";

import { useState } from "react";
import { SectionHeading } from "@/shared/ui/section-heading";
import { Badge } from "@/shared/ui/badge";
import {
  DataTable,
  type DataTableMobileRowProps,
} from "@/shared/ui/data-table";
import { MobileListRow } from "@/shared/ui/mobile-list-row";
import { Button } from "@/shared/ui/button";
import { PiDownloadSimple } from "react-icons/pi";
import { toast } from "sonner";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { FilterChips } from "@/shared/ui/filter-chips";
import { format, parseISO } from "date-fns";
import type { ColumnDef } from "@tanstack/react-table";
import type {
  CreditTopupRequest,
  SubscriptionInvoice,
} from "../types/subscriptions.types";
import { getBillingStatusVariant } from "@/shared/lib/status-variants";

type HistoryTab = "all" | "subscription" | "credit_topup";

// ── Unified row type ──────────────────────────────────────────
type BillingRow = {
  id: string;
  /**
   * The subscription_invoices id, which is what the PDF is fetched by.
   * Absent on top-up rows built from credit_topup_requests — their `id`
   * is the request's, not the invoice's, so it would not resolve.
   */
  invoiceId?: string;
  type: "subscription" | "credit_topup";
  description: string;
  amountNGN: number;
  /** Set when Apple or Google sold this, in the buyer's currency; amountNGN is then a placeholder 0. */
  billedBy?: "Apple" | "Google";
  status: string;
  reference: string | null;
  date: string;
};

const columns: ColumnDef<BillingRow>[] = [
  {
    id: "description",
    header: "Description",
    cell: ({ row }) => (
      <p className="text-sm font-medium">{row.original.description}</p>
    ),
  },
  {
    id: "amount",
    header: "Amount",
    cell: ({ row }) =>
      row.original.billedBy ? (
        <p className="text-sm text-muted-foreground">
          Billed by {row.original.billedBy}
        </p>
      ) : (
        <p className="font-medium">
          ₦{row.original.amountNGN.toLocaleString()}
        </p>
      ),
  },
  {
    id: "reference",
    header: "Reference",
    cell: ({ row }) => (
      <p className="text-[13px] text-muted-foreground">
        {row.original.reference ?? "—"}
      </p>
    ),
  },
  {
    id: "date",
    header: "Date",
    cell: ({ row }) => (
      <p className="text-sm text-muted-foreground">
        {format(parseISO(row.original.date), "MMM d, yyyy")}
      </p>
    ),
  },
  {
    id: "invoice",
    header: "",
    cell: ({ row }) => <InvoiceButton row={row.original} />,
  },
  {
    id: "status",
    header: "Status",
    cell: ({ row }) => {
      const status = row.original.status;
      return (
        <Badge variant={getBillingStatusVariant(status)}>
          {status.charAt(0).toUpperCase() + status.slice(1)}
        </Badge>
      );
    },
  },
];

/**
 * Downloads the invoice for one payment.
 *
 * Fetches as a blob rather than reusing useDownloadFile: that helper
 * expects a JSON body carrying an S3 url, while invoices are rendered on
 * demand and streamed back as the PDF itself.
 */
function InvoiceButton({ row }: { row: BillingRow }) {
  const axios = useAxiosAuth();
  const [busy, setBusy] = useState(false);

  // Any invoice we can resolve to a subscription_invoices id can be
  // downloaded, open ones included — an unpaid invoice is precisely the
  // document a finance team needs to raise a purchase order against.
  // Only rows with no invoice id (a top-up request with no matching
  // invoice) have nothing to fetch. Store-billed rows get their receipt
  // from Apple or Google, not from us.
  if (!row.invoiceId || row.billedBy) return null;

  const download = async () => {
    setBusy(true);
    try {
      const res = await axios.get(
        `/api/subscriptions/invoices/${row.invoiceId}/pdf`,
        { responseType: "blob" },
      );
      const url = URL.createObjectURL(res.data as Blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `invoice-${row.reference ?? row.invoiceId}.pdf`;
      a.click();
      // Revoked on the next tick so the click has taken effect first.
      setTimeout(() => URL.revokeObjectURL(url), 0);
    } catch {
      toast.error("Could not download that invoice");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Button
      variant="outline"
      size="sm"
      onClick={download}
      disabled={busy}
      aria-label="Download invoice"
    >
      <PiDownloadSimple className="size-4" aria-hidden />
      {busy ? "Preparing…" : "Invoice"}
    </Button>
  );
}

/** A payment on a phone: what it was, when and its reference; how much. */
function BillingMobileRow({ row }: DataTableMobileRowProps<BillingRow>) {
  const r = row.original;
  return (
    <MobileListRow
      title={r.description}
      lines={[format(parseISO(r.date), "d MMM yyyy"), r.reference]}
      amount={
        r.billedBy ? (
          <span className="text-[13px] font-normal text-muted-foreground">
            Billed by {r.billedBy}
          </span>
        ) : (
          `₦${r.amountNGN.toLocaleString()}`
        )
      }
      status={
        <Badge variant={getBillingStatusVariant(r.status)}>
          {r.status.charAt(0).toUpperCase() + r.status.slice(1)}
        </Badge>
      }
      footer={r.invoiceId && !r.billedBy ? <InvoiceButton row={r} /> : null}
    />
  );
}

type Props = {
  topups: CreditTopupRequest[];
  invoices: SubscriptionInvoice[];
  isLoading: boolean;
};

export function BillingHistory({ topups, invoices, isLoading }: Props) {
  const [tab, setTab] = useState<HistoryTab>("all");

  // ── Normalise into unified rows ───────────────────────────
  const topupRows: BillingRow[] = topups.map((t) => ({
    id: t.id,
    type: "credit_topup" as const,
    description: `${t.credits.toLocaleString()} credits`,
    amountNGN: t.amountNGN,
    status: t.status,
    reference: t.paystackReference,
    date: t.paidAt ?? t.createdAt,
    // Matched by reference below — the top-up request and its invoice are
    // separate rows and only the reference is common to both.
    invoiceId: invoices.find(
      (inv) => inv.paystackReference === t.paystackReference,
    )?.id,
  }));

  const invoiceRows: BillingRow[] = invoices
    .filter((inv) => inv.type === "subscription") // ← filter out credit_topup
    .map((inv) => ({
      id: inv.id,
      type: "subscription" as const,
      description: "Subscription payment",
      amountNGN: inv.amountNGN,
      billedBy: inv.appleTransactionId
        ? ("Apple" as const)
        : inv.googleOrderId
          ? ("Google" as const)
          : undefined,
      status: inv.status,
      reference:
        inv.paystackReference ?? inv.appleTransactionId ?? inv.googleOrderId,
      date: inv.paidAt ?? inv.createdAt,
      invoiceId: inv.id,
    }));

  const allRows = [...topupRows, ...invoiceRows].sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
  );

  const filtered =
    tab === "all" ? allRows : allRows.filter((r) => r.type === tab);

  return (
    <div className="space-y-4">
      <SectionHeading>Billing history</SectionHeading>
      <DataTable
        columns={columns}
        data={isLoading ? [] : filtered}
        mobileRow={BillingMobileRow}
        filterKey="reference"
        filterPlaceholder="Search by reference..."
        emptyState={{
          title: "No billing history",
          description:
            "Subscription payments and credit purchases will appear here.",
        }}
        toolbarLeft={
          <FilterChips<HistoryTab>
            value={tab}
            onChange={setTab}
            chips={[
              { value: "all", label: "All", count: allRows.length },
              {
                value: "subscription",
                label: "Subscriptions",
                showZero: false,
              },
              { value: "credit_topup", label: "Credits", showZero: false },
            ]}
            wrap
          />
        }
      />
    </div>
  );
}
