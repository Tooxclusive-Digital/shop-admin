import { redirect } from "next/navigation";

/**
 * Barcodes moved into a modal on the products page — its whole content
 * was three store-wide actions, which did not warrant a nav entry.
 * Kept as a redirect so existing bookmarks and links still land
 * somewhere useful.
 */
const page = () => {
  redirect("/products?tab=products");
};

export default page;
