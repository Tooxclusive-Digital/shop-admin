"use client";

import { useRouter } from "next/navigation";
import { Button } from "@/shared/ui/button";
import { useAuthPermissions } from "@/lib/auth/use-permissions";
import { useCategoryPermissions } from "../hooks/use-category-permissions";

export function NewCollectionButton() {
  const router = useRouter();
  const { permissions } = useAuthPermissions();
  const { canCreate } = useCategoryPermissions(permissions);

  if (!canCreate) return null;

  return (
    <Button onClick={() => router.push("/products/categories/new?tab=collections")}>
      New collection
    </Button>
  );
}
