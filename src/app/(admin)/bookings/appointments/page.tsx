import PageHeader from "@/shared/ui/page-header";
import { AppointmentsTable } from "@/features/booking/appointments/ui/appointments-table";

const page = () => (
  <>
    <PageHeader
      title="Appointments"
      description="Bookings made from your storefront, or created here manually."
    />
    <AppointmentsTable />
  </>
);

export default page;
