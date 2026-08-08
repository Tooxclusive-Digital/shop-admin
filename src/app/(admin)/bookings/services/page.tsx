import Link from "next/link";
import PageHeader from "@/shared/ui/page-header";
import { Button } from "@/shared/ui/button";
import { ServicesTable } from "@/features/booking/services/ui/services-table";

const page = () => (
  <>
    <PageHeader
      title="Services"
      description="The services customers can book from your storefront, with pricing, duration, and deposit rules."
    >
      <Button asChild>
        <Link href="/bookings/services/new">New service</Link>
      </Button>
    </PageHeader>
    <ServicesTable />
  </>
);

export default page;
