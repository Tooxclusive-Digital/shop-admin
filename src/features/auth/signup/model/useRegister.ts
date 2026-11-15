"use client";

import { isAxiosError } from "@/shared/api/axios";
import { getErrorMessage } from "@/shared/utils/get-error-message";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { signIn } from "next-auth/react";
import { toast } from "sonner";
import { RegisterValues } from "./register.schema";
import { registerApi } from "./register.api";

export const useRegister = () => {
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  const register = async (
    values: RegisterValues,
    social?: { ticket: string; provider: "google" | "apple" },
  ) => {
    const slug = values.companyName.trim().toLowerCase().replace(/\s+/g, "-");
    try {
      const res = social
        ? await registerApi.registerWithProvider(social.provider, {
            companyName: values.companyName,
            firstName: values.firstName,
            lastName: values.lastName,
            country: values.country,
            useCase: values.useCase,
            allowMarketingEmails: values.allowMarketingEmails,
            ticket: social.ticket,
          })
        : await registerApi.register(values, slug);

      if (res.status === 201) {
        const { user, backendTokens, permissions } = res.data.data;

await signIn("credentials", {
          user: JSON.stringify(user),
          backendTokens: JSON.stringify(backendTokens),
          permissions: JSON.stringify(permissions ?? []),
          redirect: false,
        });

        toast.success("Account created! Let's set up your store.");
        router.push("/setup");
      }
    } catch (err) {
      if (isAxiosError(err) && err.response) {
        setError(err.response.data?.error?.message ?? "Registration failed");
        return {
          error: getErrorMessage(err.response.data?.error?.message),
        };
      } else {
        return { error: getErrorMessage(err) };
      }
    }
  };

  return { register, error };
};
