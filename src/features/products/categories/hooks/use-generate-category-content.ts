"use client";

import { useState } from "react";
import type { AxiosInstance } from "axios";
import { getErrorMessage } from "@/shared/utils/get-error-message";

export type GenerateCategoryContentInput = {
  storeId: string;
  name: string;
  description?: string;
  parentName?: string;
};

export type GeneratedCategoryContent = {
  description: string;
  afterContentHtml: string;
};

export function useGenerateCategoryContent(axios: AxiosInstance) {
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const generate = async (
    input: GenerateCategoryContentInput,
  ): Promise<GeneratedCategoryContent | null> => {
    setIsGenerating(true);
    setError(null);
    try {
      const res = await axios.post(
        "/api/catalog/categories/generate-content",
        input,
      );
      return res.data.data as GeneratedCategoryContent;
    } catch (e) {
      setError(getErrorMessage(e));
      return null;
    } finally {
      setIsGenerating(false);
    }
  };

  return { generate, isGenerating, error };
}
