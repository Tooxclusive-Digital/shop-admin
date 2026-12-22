"use client";

import { ArrowLeftRight, Store } from "lucide-react";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import Loading from "@/shared/ui/loading";
import { EmptyState } from "@/shared/ui/empty-state";
import { useDebounceCallback } from "@/shared/hooks/use-debounce";
import { DataTable } from "@/shared/ui/data-table";

import { LedgerQueryParams, useGetLedger } from "../hooks/use-ledger";
import type { LedgerTab } from "../constants/ledger-tabs";
import { movementHref } from "../lib/movement-href";
import { ledgerColumns } from "./ledger-columns";

import { FilterChips, type FilterChip } from "@/shared/ui/filter-chips";
import { LedgerMobileRow } from "./ledger-mobile-row";
import { useStoreScope } from "@/lib/providers/store-scope-provider";

export default function LedgerClient() {
  const router = useRouter();
  const { data: session, status: authStatus } = useSession();
  const axios = useAxiosAuth();
  const { activeStoreId } = useStoreScope();

  const [tab, setTab] = useState<LedgerTab>("deductions");
  const [q, setQ] = useState("");
  const [qInput, setQInput] = useState("");

  const { debounced } = useDebounceCallback((v: string) => setQ(v), 400);

  const params = useMemo(
    (): LedgerQueryParams => ({
      limit: 500,
      offset: 0,
      tab,
      q: q.trim() || undefined,
      storeId: activeStoreId || undefined,
    }),
    [tab, q, activeStoreId],
  );

  const { data, isLoading } = useGetLedger(session, axios, params);

  if (authStatus === "loading" || (isLoading && activeStoreId)) return <Loading />;

  if (!activeStoreId) {
    return (
      <section className="space-y-4 mt-10">
        <EmptyState
          icon={<Store />}
          title="Select a store"
          description="Choose a store to view its stock movements."
        />
      </section>
    );
  }

  const rows = data?.rows ?? [];

  const chips: FilterChip<LedgerTab>[] = [
    { value: "deductions", label: "Deductions" },
    { value: "reservations", label: "Reservations" },
    { value: "releases", label: "Releases" },
    { value: "transfers", label: "Transfers" },
    { value: "adjustments", label: "Adjustments" },
    { value: "all", label: "All" },
  ];

  const emptyDescription = () => {
    if (q.trim()) return "Try a different search term.";
    if (tab === "transfers") return "Completed transfers will appear here.";
    if (tab === "adjustments")
      return "Manual stock adjustments will appear here.";
    return "Once orders reserve or deduct stock, movements will appear here.";
  };

  if ((tab === "all" || tab === "deductions") && !q.trim() && rows.length === 0) {
    return (
      <section className="space-y-4 mt-10">
        <EmptyState
          icon={<ArrowLeftRight />}
          title="No stock movements yet"
          description="Every reservation, deduction, transfer, and manual adjustment to your inventory gets logged here, so you can trace exactly where your stock went."
        />
      </section>
    );
  }

  // Chips and search share one row under the header, as on Orders, with
  // 20px more room under the header buttons.
  return (
    <section className="space-y-4 pt-5">
      <DataTable
        columns={ledgerColumns()}
        data={rows}
        showSearch={false}
        mobileRow={LedgerMobileRow}
        onRowClick={(r) => {
          const href = movementHref(r);
          if (href) router.push(href);
        }}
        canClickRow={(r) => !!movementHref(r)}
        serverSearch={{
          value: qInput,
          onChange: (value) => {
            setQInput(value);
            debounced(value);
          },
          placeholder: "Search note or meta...",
        }}
        emptyState={{
          title: q.trim() ? "No results" : "No ledger movements",
          description: emptyDescription(),
        }}
        toolbarLeft={
          <FilterChips<LedgerTab>
            value={tab}
            onChange={setTab}
            chips={chips}
            wrap={false}
            scrollable
          />
        }
      />
    </section>
  );
}
