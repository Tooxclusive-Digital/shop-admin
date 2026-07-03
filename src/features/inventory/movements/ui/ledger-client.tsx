"use client";

import { useMemo, useState } from "react";
import { useSession } from "next-auth/react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import Loading from "@/shared/ui/loading";
import { EmptyState } from "@/shared/ui/empty-state";
import { Input } from "@/shared/ui/input";
import { useDebounceCallback } from "@/shared/hooks/use-debounce";
import { DataTable } from "@/shared/ui/data-table";

import { LedgerQueryParams, useGetLedger } from "../hooks/use-ledger";
import type { LedgerTab } from "../constants/ledger-tabs";
import { ledgerColumns } from "./ledger-columns";

import { FilterChips, type FilterChip } from "@/shared/ui/filter-chips";
import { LedgerMobileRow } from "./ledger-mobile-row";
import { useStoreScope } from "@/lib/providers/store-scope-provider";

export default function LedgerClient() {
  const { data: session, status: authStatus } = useSession();
  const axios = useAxiosAuth();
  const { activeStoreId } = useStoreScope();

  const [tab, setTab] = useState<LedgerTab>("all");
  const [q, setQ] = useState("");
  const [qInput, setQInput] = useState("");

  const { debounced } = useDebounceCallback((v: string) => setQ(v), 400);

  const params = useMemo(
    (): LedgerQueryParams => ({
      limit: 50,
      offset: 0,
      tab,
      q: q.trim() || undefined,
    }),
    [tab, q],
  );

  const { data, isLoading } = useGetLedger(session, axios, params);

  if (authStatus === "loading") return <Loading />;

  const rows = data?.rows ?? [];

  const chips: FilterChip<LedgerTab>[] = [
    { value: "all", label: "All" },
    { value: "deductions", label: "Deductions" },
    { value: "reservations", label: "Reservations" },
    { value: "releases", label: "Releases" },
    { value: "transfers", label: "Transfers" },
    { value: "adjustments", label: "Adjustments" },
  ];

  const emptyDescription = () => {
    if (q.trim()) return "Try a different search term.";
    if (tab === "transfers") return "Completed transfers will appear here.";
    if (tab === "adjustments") return "Manual stock adjustments will appear here.";
    return "Once orders reserve or deduct stock, movements will appear here.";
  };

  return (
    <section className="space-y-4 mt-10">
      <DataTable
        columns={ledgerColumns()}
        data={isLoading ? [] : rows}
        showSearch={false}
        mobileRow={LedgerMobileRow}
        toolbarClassName="pb-8"
        toolbarLeft={
          <FilterChips<LedgerTab>
            value={tab}
            onChange={setTab}
            chips={chips}
            wrap={false}
            scrollable
          />
        }
        toolbarRight={
          <Input
            value={qInput}
            onChange={(e) => {
              const value = e.target.value;
              setQInput(value);
              debounced(value);
            }}
            placeholder="Search note or meta..."
            className="w-full sm:w-72"
          />
        }
      />

      {!isLoading && rows.length === 0 ? (
        <EmptyState
          title={q.trim() ? "No results" : "No ledger movements"}
          description={emptyDescription()}
        />
      ) : null}
    </section>
  );
}
