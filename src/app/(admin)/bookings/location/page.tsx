import PageHeader from "@/shared/ui/page-header";
import { BackButton } from "@/shared/ui/back-button";
import { BookingLocationForm } from "@/features/booking/locations/ui/booking-location-form";

const page = () => (
  <>
    <BackButton href="/bookings/schedule" label="Schedule" className="mb-2" />
    <PageHeader
      title="Location"
      description="Where your bookings take place. This address appears on the calendar invite clients receive."
      tooltip="Clients get this address on their calendar invite. Use arrival notes for what the address alone doesn't tell them, like parking or which bell to ring."
    />
    <BookingLocationForm />
  </>
);

export default page;
