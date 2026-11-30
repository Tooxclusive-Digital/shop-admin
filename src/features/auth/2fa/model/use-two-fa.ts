"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { isAxiosError } from "@/shared/api/axios";
import { getErrorMessage } from "@/shared/utils/get-error-message";
import { apiResendCode, apiVerifyCode } from "./two-fa.api";
import { connectPendingApple } from "@/features/auth/apple/pending-apple-link";
import { takeReturnPath } from "@/features/auth/return-path";

export function useTwoFa(tempToken: string | null) {
  const axiosInstance = useAxiosAuth();
  const router = useRouter();

  const [verifyError, setVerifyError] = useState<string | null>(null);
  const [resendError, setResendError] = useState<string | null>(null);
  const [resendVisible, setResendVisible] = useState(false);
  const [isResending, setIsResending] = useState(false);

  const verifyCode = async (code: string) => {
    setVerifyError(null);

    try {
      const res = await apiVerifyCode(axiosInstance, { code, tempToken });
      // verify-code answers like login, unwrapped: { success, user,
      // backendTokens, permissions, onboardingCompleted }.
      const data = res.data;

      if (!data?.success || !data.user || !data.backendTokens) {
        setVerifyError("Invalid code");
        return;
      }

      const signInRes = await signIn("credentials", {
        redirect: false,
        user: JSON.stringify(data.user),
        backendTokens: JSON.stringify(data.backendTokens),
        permissions: JSON.stringify(data.permissions),
      });

      if (signInRes?.error) {
        setVerifyError(signInRes.error);
        return;
      }

      // "Already use SalesCenta?" from an Apple signup, via the 2FA step.
      await connectPendingApple(data.backendTokens.accessToken);

      if (!data.onboardingCompleted && data.user.role === "owner") {
        router.push("/setup");
      } else {
        router.push(takeReturnPath() ?? "/dashboard");
      }
    } catch (error) {
      if (isAxiosError(error) && error.response) {
        // A wrong or expired code is a 400 with { message }.
        setVerifyError(
          error.response.data?.message ??
            error.response.data?.error?.message ??
            "Verification failed"
        );
      } else {
        setVerifyError(getErrorMessage(error));
      }
    }
  };

  const resendCode = async () => {
    setResendError(null);
    setResendVisible(false);
    setIsResending(true);

    try {
      const res = await apiResendCode(axiosInstance, { tempToken });
      const data = res.data;

      if (data.status === "error") {
        setResendError(data.message ?? "Failed to resend code");
        return;
      }

      if (data.status === "success") {
        setResendVisible(true);
        setResendError(null);
      }
    } catch (error) {
      if (isAxiosError(error) && error.response) {
        setResendError(
          error.response.data?.error?.message ?? "Failed to resend code"
        );
      } else {
        setResendError(getErrorMessage(error));
      }
    } finally {
      setIsResending(false);
    }
  };

  return {
    verifyError,
    resendError,
    resendVisible,
    isResending,
    verifyCode,
    resendCode,
  };
}
