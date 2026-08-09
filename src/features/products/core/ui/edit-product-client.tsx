"use client";

import { BackButton } from "@/shared/ui/back-button";
import { EditProduct } from "./edit-product";
import { ProductVariants } from "./product-variants";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/shared/ui/tabs"; // adjust path if needed

const EditProductClient = ({ productId }: { productId: string }) => {
  return (
    <>
      <BackButton href="/products?tab=products" label="Back to products" />
      <Tabs defaultValue="attributes" className="space-y-6 mt-0">
        <TabsList>
          <TabsTrigger value="attributes">Edit Product</TabsTrigger>
          <TabsTrigger value="variations">Attributes & Variations</TabsTrigger>
        </TabsList>

        <TabsContent value="attributes" className="space-y-6">
          {/* key forces a full remount per product — without it React
              reuses the same form/localImages state across navigations
              between products, which is what caused productType (and
              anything else keyed off internal state) to render stale or
              blank on a second visit instead of properly re-hydrating. */}
          <EditProduct key={productId} productId={productId} />
        </TabsContent>

        <TabsContent value="variations" className="space-y-6">
          <ProductVariants key={productId} productId={productId} />
        </TabsContent>
      </Tabs>
    </>
  );
};

export default EditProductClient;
