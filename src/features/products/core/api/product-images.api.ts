import { AxiosInstance } from "axios";

export type ProductGalleryImage = {
  id: string;
  url: string;
  altText: string | null;
  variantId: string | null;
  position: number;
  mimeType?: string | null;
};

/**
 * The product's photos, for picking a variant's or a colour's photo. The
 * gallery's video is left out: it can't stand in for either.
 */
export async function fetchProductImages(
  axios: AxiosInstance,
  productId: string
): Promise<ProductGalleryImage[]> {
  const res = await axios.get(`/api/product-images/products/${productId}`);
  return (res.data.data as ProductGalleryImage[]).filter(
    (img) => !(img.mimeType ?? "").toLowerCase().startsWith("video/")
  );
}
