import { redirect } from "next/navigation";

// Folded into the services page as a tab. Kept as a redirect so existing
// links and bookmarks still land in the right place.
const page = () => redirect("/bookings/services?tab=categories");

export default page;
