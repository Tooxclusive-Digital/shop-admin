import PageHeader from "@/shared/ui/page-header";
import { BackButton } from "@/shared/ui/back-button";
import { BookingLocationForm } from "@/features/booking/locations/ui/booking-location-form";

const page = () => (
  <>
    <BackButton href="/bookings/schedule" label="Schedule" className="mb-2" />
    <PageHeader
      title="Location"
      description="Where your bookings take place. This address appears on the calendar invite clients receive."
    />
    <BookingLocationForm />
  </>
);

export default page;
