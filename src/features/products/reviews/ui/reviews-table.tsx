"use client";

import { useMemo, useState } from "react";
import type { PaginationState } from "@tanstack/react-table";
import { useSession } from "next-auth/react";

import Loading from "@/shared/ui/loading";
import { DataTable } from "@/shared/ui/data-table";
import { Input } from "@/shared/ui/input";
import { useGetReviews, useReviewCounts } from "../hooks/use-reviews";
import type { Review } from "../types/review.type";
import { reviewColumns } from "./review-columns";
import { UpdateReviewModal } from "./update-review-modal";
import { useDebounceCallback } from "@/shared/hooks/use-debounce";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { FilterChips, type FilterChip } from "@/shared/ui/filter-chips";
import { ReviewsMobileRow } from "./reviews-mobile-row";
import { EmptyState } from "@/shared/ui/empty-state";

type StatusTab = "all" | "approved" | "pending";

export function ReviewsTable() {
  const { data: session, status: authStatus } = useSession();
  const { activeStoreId } = useStoreScope();
  const [statusTab, setStatusTab] = useState<StatusTab>("pending");
  const [search, setSearch] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 100,
  });
  const resetPage = () =>
    setPagination((p) => (p.pageIndex === 0 ? p : { ...p, pageIndex: 0 }));
  const handleTabChange = (next: StatusTab) => {
    resetPage();
    setStatusTab(next);
  };

  const [selected, setSelected] = useState<Review | null>(null);
  const [open, setOpen] = useState(false);

  const { debounced: debouncedSearch } = useDebounceCallback(
    (value: string) => {
      setSearch(value);
    },
    400,
  );

  const counts = useReviewCounts(
    {
      search: search.trim() || undefined,
      storeId: activeStoreId || undefined,
    },
    session,
  );

  const query = useMemo(() => {
    const isApproved =
      statusTab === "approved"
        ? true
        : statusTab === "pending"
          ? false
          : undefined;

    // Server-driven: one page at a time.
    return {
      limit: pagination.pageSize,
      offset: pagination.pageIndex * pagination.pageSize,
      isApproved,
      search: search.trim() || undefined,
      storeId: activeStoreId || undefined,
    };
  }, [statusTab, search, activeStoreId, pagination]);

  const { data, isLoading } = useGetReviews(query, session);
  const reviews = data?.items ?? [];
  const totalCount = data?.total ?? 0;

  const cols = useMemo(
    () =>
      reviewColumns({
        onModerate: (r) => {
          setSelected(r);
          setOpen(true);
        },
      }),
    [],
  );

  if (authStatus === "loading" || isLoading) return <Loading />;

  // No reviews at all yet (and no search narrowing the result) — replace the table with guidance.
  if (!search.trim() && (counts.all ?? 0) === 0) {
    return (
      <EmptyState
        illustration={{ src: "/illustrations/chilling.svg", alt: "" }}
        title="No reviews yet"
        description="Once customers start reviewing products they've bought, their feedback will land here for you to read, approve, and respond to before it goes live on your storefront."
      />
    );
  }

  const chips: FilterChip<StatusTab>[] = [
    { value: "pending", label: "Pending", count: counts.pending },
    { value: "approved", label: "Approved", count: counts.approved },
    { value: "all", label: "All", count: counts.all },
  ];

  return (
    <section className="space-y-4 mt-10">
      <DataTable
        columns={cols}
        data={reviews}
        showSearch={false}
        serverPagination={{
          rowCount: totalCount,
          pagination,
          onPaginationChange: setPagination,
        }}
        mobileRow={ReviewsMobileRow}
        toolbarClassName="pb-8"
        emptyState={{
          title: "No reviews match this filter",
          description: "Try a different status tab or search term.",
        }}
        toolbarLeft={
          <FilterChips<StatusTab>
            value={statusTab}
            onChange={handleTabChange}
            chips={chips}
            wrap
          />
        }
        tableMeta={{
          onModerate: (r: Review) => {
            setSelected(r);
            setOpen(true);
          },
        }}
        toolbarRight={
          <Input
            value={searchInput}
            onChange={(e) => {
              const value = e.target.value;
              resetPage();
              setSearchInput(value);
              debouncedSearch(value);
            }}
            placeholder="Search name, email, or review text..."
            className="w-full sm:w-72"
          />
        }
      />

      <UpdateReviewModal
        open={open}
        review={selected}
        onClose={() => {
          setOpen(false);
          setSelected(null);
        }}
      />
    </section>
  );
}
