"use client";

import { CircleCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import Loading from "@/shared/ui/loading";
import { Button } from "@/shared/ui/button";
import {
  DataTable,
  type DataTableMobileRowProps,
} from "@/shared/ui/data-table";
import { MobileListRow } from "@/shared/ui/mobile-list-row";
import { EmptyState } from "@/shared/ui/empty-state";
import Link from "next/link";
import { useFormatMoney } from "@/shared/utils/format-money";
import { formatOrderDate } from "@/features/orders/lib/order-date";
import {
  useGetPendingOrderPaymentsForReview,
  type PendingOrderPaymentReviewItem,
} from "../hooks/use-payments";

/** A bank transfer to check, on a phone: its order, reference and amount. */
function PendingPaymentMobileRow({
  row,
  onRowClick,
}: DataTableMobileRowProps<PendingOrderPaymentReviewItem>) {
  const p = row.original;
  const { fromMinor } = useFormatMoney();
  return (
    <MobileListRow
      onClick={onRowClick && (() => onRowClick(p))}
      title={p.orderNumber ?? "No order"}
      lines={[p.reference, p.createdAt && formatOrderDate(p.createdAt)]}
      amount={fromMinor(p.amountMinor, p.currency)}
      footer={
        p.orderId ? (
          <Button asChild variant="outline" size="sm" className="h-8">
            <Link href={`/sales/orders/${p.orderId}`}>Review on order</Link>
          </Button>
        ) : null
      }
    />
  );
}

export function PendingOrderPaymentsReviewClient() {
  const router = useRouter();
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const { fromMinor } = useFormatMoney();

  const { data: rows = [], isLoading } = useGetPendingOrderPaymentsForReview(
    session,
    axios,
  );

  if (isLoading) return <Loading />;

  if (rows.length === 0) {
    return (
      <EmptyState
        icon={<CircleCheck />}
        title="All caught up"
        description="No bank transfer proof is waiting on your review right now. New submissions will show up here."
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="mt-2">
        <DataTable
          columns={[
            {
              accessorKey: "orderNumber",
              header: "Order",
            },
            {
              accessorKey: "amountMinor",
              header: "Amount",
              cell: ({ row }) =>
                fromMinor(row.original.amountMinor, row.original.currency),
            },
            {
              accessorKey: "reference",
              header: "Reference",
              cell: ({ row }) => row.original.reference ?? "—",
            },
            {
              accessorKey: "createdAt",
              header: "Date",
              cell: ({ row }) =>
                row.original.createdAt
                  ? new Date(row.original.createdAt).toLocaleDateString()
                  : "—",
            },
            {
              id: "action",
              header: "Action",
              cell: ({ row }) => {
                const orderId = row.original.orderId;
                if (!orderId) return null;

                return (
                  <Button asChild variant="outline">
                    <Link
                      href={`/sales/orders/${orderId}`}
                      onClick={(e) => e.stopPropagation()}
                    >
                      Review on order
                    </Link>
                  </Button>
                );
              },
            },
          ]}
          data={rows}
          mobileRow={PendingPaymentMobileRow}
          onRowClick={(p) => router.push(`/sales/orders/${p.orderId}`)}
          canClickRow={(p) => !!p.orderId}
        />
      </div>
    </div>
  );
}
