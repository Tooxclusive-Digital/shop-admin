// src/features/analytics/commerce/ui/top-products-data-table.tsx
"use client";

import { Package } from "lucide-react";
import { useMemo } from "react";
import { DataTable } from "@/shared/ui/data-table";
import { topProductsColumns } from "./top-products-columns";
import { TopProductsMobileRow } from "./top-products-mobile-row";
import type { CommerceTopProductRow } from "../../overview/types/commerce-analytics.type";
import { useFormatMoney } from "@/shared/utils/format-money";

export function TopProductsDataTable({
  data,
}: {
  data: CommerceTopProductRow[];
  toolbarRight?: React.ReactNode;
}) {
  const { money } = useFormatMoney();
  const columns = useMemo(() => topProductsColumns(money), [money]);

  return (
    <DataTable
      columns={columns}
      data={data}
      filterKey="product"
      filterPlaceholder="Search products..."
      mobileRow={TopProductsMobileRow}
      emptyState={{
        icon: <Package />,
        title: "No product sales in this range",
        description: "Try a wider date range once you have more sales.",
      }}
    />
  );
}
