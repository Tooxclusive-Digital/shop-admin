import { redirect } from "next/navigation";

// Store settings now follow the top-bar store switcher at /settings/stores;
// this keeps old links working.
const page = () => {
  redirect("/settings/stores");
};

export default page;
