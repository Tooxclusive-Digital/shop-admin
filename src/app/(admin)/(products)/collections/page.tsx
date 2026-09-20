import { Suspense } from "react";
import { CatalogSetupClient } from "@/features/products/categories/ui/catalog-setup-client";

const page = () => (
  // CatalogSetupClient reads ?tab to decide which tab is active, and
  // useSearchParams needs a Suspense boundary above it or the route
  // opts out of static rendering.
  <Suspense>
    <CatalogSetupClient />
  </Suspense>
);

export default page;
