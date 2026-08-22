import { Suspense } from "react";
import { ServicesClient } from "@/features/booking/core/ui/services-client";

// The client reads its active tab from a search param, and useSearchParams
// needs a Suspense boundary above it or the whole route opts out of static
// rendering.
const page = () => (
  <Suspense>
    <ServicesClient />
  </Suspense>
);

export default page;
