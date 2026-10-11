"use client";

import { useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import PageHeader from "@/shared/ui/page-header";
import { Button } from "@/shared/ui/button";
import { Tabs, TabsContent } from "@/shared/ui/tabs";
import { FilterChip, FilterChips } from "@/shared/ui/filter-chips";
import { ServicesTable } from "@/features/booking/services/ui/services-table";
import { ServiceCategoriesTable } from "@/features/booking/service-categories/ui/service-categories-table";
import { ServiceAddonsTable } from "@/features/booking/service-addons/ui/service-addons-table";
import { ResourcesTable } from "@/features/booking/resources/ui/resources-table";
import { NewStaffMemberButton } from "@/features/booking/resources/ui/new-staff-member-button";

type ServicesTabKey = "services" | "categories" | "addons" | "staff";

const CHIPS: FilterChip<ServicesTabKey>[] = [
  { value: "services", label: "Services" },
  { value: "categories", label: "Categories" },
  { value: "addons", label: "Add-ons" },
  { value: "staff", label: "Staff" },
];

/**
 * The description changes with the tab rather than describing all three
 * at once, which would be vague enough to say nothing.
 */
const DESCRIPTIONS: Record<ServicesTabKey, string> = {
  services:
    "The services customers can book from your storefront, with pricing, duration, and deposit rules.",
  categories: "Group related services together, e.g. Bridal, Editorial.",
  addons:
    "Optional charges guests can select on any booking, e.g. home service fee, transportation.",
  staff:
    "Who performs your bookable services. Open someone to set their hours and time off.",
};

/**
 * Services, categories and add-ons on one page.
 *
 * They were three sidebar entries, but categories and add-ons exist only
 * to support services — set up once, rarely revisited. Three destinations
 * made the nav longer than the work warranted, and meant leaving the page
 * to add a category part-way through defining a service.
 *
 * Tabs on desktop, chips on mobile: the same pairing team-security uses,
 * since a horizontal tab strip does not survive a narrow screen.
 */
export function ServicesClient() {
  const router = useRouter();
  const params = useSearchParams();

  // Kept in the URL so a tab is linkable and the browser back button
  // returns to the previous tab rather than leaving the page. An unknown
  // or missing value falls back to services.
  const raw = params.get("tab");
  const tab: ServicesTabKey = CHIPS.some((c) => c.value === raw)
    ? (raw as ServicesTabKey)
    : "services";

  // The tables publish their create handler here so the header button
  // can trigger a dialog that lives inside them.
  const createRef = useRef<(() => void) | null>(null);

  const setTab = (next: ServicesTabKey) => {
    // replace, not push: switching tabs is not a navigation a reader
    // wants to step back through one at a time.
    router.replace(
      next === "services"
        ? "/bookings/services"
        : `/bookings/services?tab=${next}`,
      { scroll: false },
    );
  };

  return (
    <Tabs
      value={tab}
      onValueChange={(v) => setTab(v as ServicesTabKey)}
      className="mt-0 w-full"
    >
      <PageHeader
        title="Services"
        description={DESCRIPTIONS[tab]}
        tooltip="Services are what clients book. Categories group them on your storefront, add-ons are optional extras on any booking, and staff are the people who perform them."
      >
        {/* One button, always present — only its action changes with the
            tab. An action that appears and disappears makes the header
            jump, and leaves two tabs with no obvious way to add
            anything. */}
        {tab === "services" ? (
          <Button asChild>
            <Link href="/bookings/services/new">New service</Link>
          </Button>
        ) : tab === "staff" ? (
          <NewStaffMemberButton />
        ) : (
          <Button onClick={() => createRef.current?.()}>
            {tab === "categories" ? "New category" : "New add-on"}
          </Button>
        )}
      </PageHeader>

      {/* Chips at every width rather than a desktop tab strip: two
          different controls for the same job read as two different
          things, and the chips already appear across the rest of the
          admin. */}
      <div className="mb-3">
        <FilterChips<ServicesTabKey>
          value={tab}
          onChange={setTab}
          chips={CHIPS}
          wrap={false}
          scrollable
        />
      </div>

      <TabsContent value="services">
        <ServicesTable />
      </TabsContent>
      <TabsContent value="categories">
        <ServiceCategoriesTable
          onRegisterCreate={(fn) => (createRef.current = fn)}
        />
      </TabsContent>
      <TabsContent value="staff">
        <ResourcesTable />
      </TabsContent>
      <TabsContent value="addons">
        <ServiceAddonsTable
          onRegisterCreate={(fn) => (createRef.current = fn)}
        />
      </TabsContent>
    </Tabs>
  );
}
