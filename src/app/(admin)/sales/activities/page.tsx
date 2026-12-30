import { redirect } from "next/navigation";

/** Activity is a panel on the Pipeline now; the old address opens it. */
const page = () => redirect("/sales/pipeline?activity=1");

export default page;
