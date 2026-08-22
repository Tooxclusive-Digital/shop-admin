import { redirect } from "next/navigation";

// Moved into Bookings as a tab. It sat under Settings › Fulfillment,
// which is two wrong turns from the services these people perform.
// Kept as a redirect so existing links still land in the right place.
const page = () => redirect("/bookings/services?tab=staff");

export default page;
