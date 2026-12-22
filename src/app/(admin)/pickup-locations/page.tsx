import { redirect } from "next/navigation";
import { PICKUP_LIST_HREF } from "@/features/fulfillment/shipping-tabs";

// The old address, kept for links saved before pickup moved to Shipping.
const page = () => redirect(PICKUP_LIST_HREF);

export default page;
