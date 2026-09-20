import { redirect } from "next/navigation";

// Collections and Colours are one page now (see collections/page.tsx).
// This route is kept, not deleted, because /settings/colours may be
// bookmarked or linked from somewhere this pass did not find.
export default function ColoursRedirect() {
  redirect("/collections?tab=colours");
}
