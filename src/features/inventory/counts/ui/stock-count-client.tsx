"use client";

import {
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  MapPin,
  StickyNote,
} from "lucide-react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useAuthPermissions } from "@/lib/auth/use-permissions";
import { useInventoryPermissions } from "../../hooks/use-inventory-permissions";
import Loading from "@/shared/ui/loading";
import { EmptyState } from "@/shared/ui/empty-state";
import PageHeader from "@/shared/ui/page-header";
import { BackButton } from "@/shared/ui/back-button";
import { Badge } from "@/shared/ui/badge";
import { Fact, FactList } from "@/shared/ui/fact-list";
import {
  getStockCountStatusLabel,
  getStockCountStatusVariant,
} from "@/shared/lib/status-variants";
import { useStockCount } from "../hooks/use-stock-counts";
import { CountSheet } from "./count-sheet";
import { CountResult } from "./count-result";
import { formatCountDate } from "./stock-count-columns";

const COUNTS_HREF = "/inventory/counts";

function byAt(name?: string | null, at?: string | null) {
  return (
    [name, at ? formatCountDate(at) : null].filter(Boolean).join(" · ") || "—"
  );
}

/**
 * One stock count. Open, for someone who can adjust stock: the sheet to
 * count on. Otherwise what was counted, and once applied what it found.
 */
export function StockCountClient({ countId }: { countId: string }) {
  const axios = useAxiosAuth();
  const { permissions, session, status: authStatus } = useAuthPermissions();
  const { canAdjust } = useInventoryPermissions(permissions);
  const { data: count, isLoading } = useStockCount(countId, session, axios);

  if (authStatus === "loading" || isLoading) return <Loading />;

  if (!count) {
    return (
      <EmptyState
        icon={<ClipboardCheck />}
        title="Count not found"
        description="This count may belong to another company, or the link is no longer valid."
        primaryAction={{ label: "Back to stock counts", href: COUNTS_HREF }}
      />
    );
  }

  const counting = count.status === "open" && canAdjust;

  return (
    <section className="space-y-6">
      <BackButton href={COUNTS_HREF} label="Back to stock counts" />

      <PageHeader
        title={`${count.reference} · ${count.locationName ?? "Unknown"}`}
        titleAddon={
          <Badge variant={getStockCountStatusVariant(count.status)}>
            {getStockCountStatusLabel(count.status)}
          </Badge>
        }
      />

      <FactList className="rounded-lg border bg-card px-4 py-3">
        <Fact icon={MapPin} label="Location">
          {count.locationName ?? "Unknown"}
        </Fact>
        <Fact icon={CalendarDays} label="Started">
          {byAt(count.createdByName, count.createdAt)}
        </Fact>
        {count.status === "completed" && (
          <Fact icon={CheckCircle2} label="Applied">
            {byAt(count.completedByName, count.completedAt)}
          </Fact>
        )}
        {count.note && (
          <Fact icon={StickyNote} label="Note" wide>
            <span className="whitespace-pre-wrap">{count.note}</span>
          </Fact>
        )}
      </FactList>

      {counting ? <CountSheet count={count} /> : <CountResult count={count} />}
    </section>
  );
}
