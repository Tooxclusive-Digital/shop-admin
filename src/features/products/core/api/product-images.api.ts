import { AxiosInstance } from "axios";

export type ProductGalleryImage = {
  id: string;
  url: string;
  altText: string | null;
  variantId: string | null;
  position: number;
};

export async function fetchProductImages(
  axios: AxiosInstance,
  productId: string
): Promise<ProductGalleryImage[]> {
  const res = await axios.get(`/api/product-images/products/${productId}`);
  return res.data.data as ProductGalleryImage[];
}
