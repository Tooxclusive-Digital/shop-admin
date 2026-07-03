"use client";

import { useSession } from "next-auth/react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import Loading from "@/shared/ui/loading";
import PageHeader from "@/shared/ui/page-header";
import { Button } from "@/shared/ui/button";
import { DataTable } from "@/shared/ui/data-table";
import { EmptyState } from "@/shared/ui/empty-state";
import Link from "next/link";
import { useGetPendingOrderPaymentsForReview } from "../hooks/use-payments";

export function PendingOrderPaymentsReviewClient() {
  const { data: session } = useSession();
  const axios = useAxiosAuth();

  const { data: rows = [], isLoading } = useGetPendingOrderPaymentsForReview(
    session,
    axios,
  );

  if (isLoading) return <Loading />;

  if (rows.length === 0) {
    return (
      <div className="space-y-4">
        <PageHeader
          title="Pending Bank Transfer Reviews"
          description="Review uploaded proof and approve order payments."
        />
        <EmptyState
          illustration={{ src: "/illustrations/laying.svg", alt: "" }}
          title="All caught up"
          description="No bank transfer proof is waiting on your review right now. New submissions will show up here."
        />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title="Pending Bank Transfer Reviews"
        description="Review uploaded proof and approve order payments."
      />

      <div className="mt-6">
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
                `${row.original.amountMinor} ${row.original.currency}`,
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
                const paymentId = row.original.paymentId;

                return (
                  <Button asChild variant="outline">
                    <Link
                      href={`/sales/payments/review/${paymentId}`}
                      onClick={(e) => e.stopPropagation()}
                    >
                      Review
                    </Link>
                  </Button>
                );
              },
            },
          ]}
          data={rows}
        />
      </div>
    </div>
  );
}
