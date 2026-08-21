import { Suspense } from "react";
import AdminCustomerDetailClient from "@/features/customers/ui/admin-customer-detail-client";

type PageParams = { customerId: string };
type PageProps = {
  params: Promise<PageParams>;
};

const page = async ({ params }: PageProps) => {
  const { customerId } = await params;
  // The client reads the `from` search param to decide where its back
  // button goes, and useSearchParams needs a Suspense boundary above it
  // or the whole route opts out of static rendering.
  return (
    <Suspense>
      <AdminCustomerDetailClient customerId={customerId} />
    </Suspense>
  );
};

export default page;
