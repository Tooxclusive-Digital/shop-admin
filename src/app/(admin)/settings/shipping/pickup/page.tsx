import { redirect } from "next/navigation";
import { PICKUP_LIST_HREF } from "@/features/fulfillment/shipping-tabs";

// Pickup is a tab of Shipping; this is the way up from a location's page.
const page = () => redirect(PICKUP_LIST_HREF);

export default page;
