"use client";

import { SearchX } from "lucide-react";
import { use } from "react";
import { useSession } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";

import PageHeader from "@/shared/ui/page-header";
import { BackButton } from "@/shared/ui/back-button";
import { EmptyState } from "@/shared/ui/empty-state";
import Loading from "@/shared/ui/loading";
import { Tabs, TabsContent } from "@/shared/ui/tabs";
import { FilterChip, FilterChips } from "@/shared/ui/filter-chips";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { useResource } from "@/features/booking/resources/hooks/use-resources";
import { ResourceForm } from "@/features/booking/resources/ui/resource-form";
import { WeeklyHoursEditor } from "@/features/booking/resources/ui/weekly-hours-editor";
import { DateOverridesEditor } from "@/features/booking/resources/ui/date-overrides-editor";

const LIST_HREF = "/bookings/services?tab=staff";

type StaffTab = "details" | "hours" | "time-off";

const CHIPS: FilterChip<StaffTab>[] = [
  { value: "details", label: "Details" },
  { value: "hours", label: "Working hours" },
  { value: "time-off", label: "Time off" },
];

const DESCRIPTIONS: Record<StaffTab, string> = {
  details: "Who they are and what they can be booked for.",
  hours: "Their usual week. Customers can only book them in these hours.",
  "time-off": "Days they're away or working different hours.",
};

type PageProps = { params: Promise<{ resourceId: string }> };

/**
 * A staff member: their details, their week and their time off, each a
 * tab. Hours used to be set from a panel on Schedule; they belong to the
 * person, and each part saves on its own, so a tab apiece rather than one
 * long form with three save buttons.
 */
const Page = ({ params }: PageProps) => {
  const { resourceId } = use(params);
  const router = useRouter();
  const search = useSearchParams();
  const { data: session, status: authStatus } = useSession();
  const { activeStoreId } = useStoreScope();
  // The list omits serviceIds; this fetches the full record, which is what
  // the form's "services this person performs" picker needs.
  const { resource, isLoading } = useResource(session, resourceId);

  // In the URL so Schedule can link straight to someone's hours.
  const raw = search.get("tab");
  const tab: StaffTab = CHIPS.some((c) => c.value === raw)
    ? (raw as StaffTab)
    : "details";
  const setTab = (next: StaffTab) =>
    router.replace(
      next === "details"
        ? `/bookings/services/staff/${resourceId}`
        : `/bookings/services/staff/${resourceId}?tab=${next}`,
      { scroll: false },
    );

  if (authStatus === "loading" || isLoading) return <Loading />;

  // A stale link, or one deleted in another tab.
  if (!activeStoreId || !resource) {
    return (
      <EmptyState
        icon={<SearchX />}
        title="Staff member not found"
        description="They may have been deleted, or you don't have a store selected."
      />
    );
  }

  return (
    <Tabs
      value={tab}
      onValueChange={(v) => setTab(v as StaffTab)}
      className="mt-0 w-full"
    >
      <BackButton href={LIST_HREF} label="Back to staff" />
      <PageHeader
        title={resource.name}
        description={DESCRIPTIONS[tab]}
        tooltip="Leave every service unchecked and this person can perform any of them, or tick specific services to limit what they can be booked for. Their working hours and time off decide when customers can book them."
      />

      <div className="mb-6">
        <FilterChips<StaffTab>
          value={tab}
          onChange={setTab}
          chips={CHIPS}
          wrap={false}
          scrollable
        />
      </div>

      <TabsContent value="details">
        <ResourceForm resource={resource} storeId={activeStoreId} />
      </TabsContent>
      <TabsContent value="hours">
        <div className="max-w-3xl">
          <WeeklyHoursEditor resourceId={resource.id} />
        </div>
      </TabsContent>
      <TabsContent value="time-off">
        <div className="max-w-3xl">
          <DateOverridesEditor resourceId={resource.id} />
        </div>
      </TabsContent>
    </Tabs>
  );
};

export default Page;
