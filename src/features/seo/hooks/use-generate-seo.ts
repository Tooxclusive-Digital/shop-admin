"use client";

import { useState } from "react";
import type { AxiosInstance } from "axios";
import { getErrorMessage } from "@/shared/utils/get-error-message";

export type GenerateSeoInput =
  | {
      entityType: "product";
      storeId: string;
      name: string;
      description?: string;
      categoryNames?: string[];
    }
  | {
      entityType: "category";
      storeId: string;
      name: string;
      description?: string;
    }
  | {
      entityType: "blogPost";
      storeId: string;
      title: string;
      excerpt?: string;
      content?: string;
    };

export type GeneratedSeo = {
  seoTitle: string;
  seoDescription: string;
};

export function useGenerateSeo(axios: AxiosInstance) {
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const generate = async (
    input: GenerateSeoInput,
  ): Promise<GeneratedSeo | null> => {
    setIsGenerating(true);
    setError(null);
    try {
      const res = await axios.post("/api/admin/seo/generate", input);
      return res.data.data as GeneratedSeo;
    } catch (e) {
      setError(getErrorMessage(e));
      return null;
    } finally {
      setIsGenerating(false);
    }
  };

  return { generate, isGenerating, error };
}
