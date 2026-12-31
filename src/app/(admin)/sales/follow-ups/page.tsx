import { redirect } from "next/navigation";

/** What's due is a view of the Pipeline now; the old address opens it. */
const page = () => redirect("/sales/pipeline?view=list&due=1");

export default page;
