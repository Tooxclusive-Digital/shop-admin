import { CreateCustomerClient } from "@/features/customers/ui/create-customer-client";

// A static segment beats the sibling [customerId] route, so /customers/new
// lands here rather than being read as a customer whose id is "new".
const page = () => <CreateCustomerClient />;

export default page;
