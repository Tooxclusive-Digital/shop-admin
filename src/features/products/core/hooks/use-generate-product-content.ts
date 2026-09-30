"use client";

import { useState } from "react";
import type { AxiosInstance } from "axios";
import { getErrorMessage } from "@/shared/utils/get-error-message";

export type GenerateProductContentInput = {
  storeId: string;
  name: string;
  description?: string;
  categoryNames?: string[];
  /** A bundle's contents, one line per included product. */
  bundleItems?: string[];
};

export type GeneratedProductContent = {
  description: string;
  details: string;
  howItFeelsAndLooks: string;
  whyYouWillLoveIt: string;
};

export function useGenerateProductContent(axios: AxiosInstance) {
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const generate = async (
    input: GenerateProductContentInput,
  ): Promise<GeneratedProductContent | null> => {
    setIsGenerating(true);
    setError(null);
    try {
      const res = await axios.post(
        "/api/catalog/products/generate-content",
        input,
      );
      return res.data.data as GeneratedProductContent;
    } catch (e) {
      setError(getErrorMessage(e));
      return null;
    } finally {
      setIsGenerating(false);
    }
  };

  return { generate, isGenerating, error };
}
