import { redirect } from "next/navigation";

// Payouts moved into Wallet (its Local tab); this keeps old links working.
const page = () => {
  redirect("/wallet");
};

export default page;
