import { redirect } from "next/navigation";

// Location moved to Settings › Bookings, beside Require approval: both
// are set once, and they crowded Schedule's header. Kept for old links.
export default function Page() {
  redirect("/settings/bookings");
}
