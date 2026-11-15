"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { useSearchParams } from "next/navigation";
import { Button } from "@/shared/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/shared/ui/form";
import { Input } from "@/shared/ui/input";
import { GoogleAuthButton } from "@/features/auth/google/google-auth-button";
import { AppleAuthButton } from "@/features/auth/apple/apple-auth-button";
import { rememberAppleTicket } from "@/features/auth/apple/pending-apple-link";
import { useEffect } from "react";
import { Mail } from "lucide-react";
import FormError from "@/shared/ui/form-error";
import Link from "next/link";
import { H3, P } from "@/shared/ui/typography";
import { loginSchema } from "@/features/auth/login/model/login.schema";
import DividerWithText from "@/shared/ui/divider-with-text";
import { useLogin } from "../model/use-login";

function LoginForm() {
  const { login, error } = useLogin();
  const searchParams = useSearchParams();
  const sessionExpired = searchParams.get("reason") === "session_expired";
  // Sent here from an Apple signup ("Already use SalesCenta?"): connect
  // that Apple ID once they've signed in the usual way.
  const appleTicket = searchParams.get("aticket");
  useEffect(() => {
    if (appleTicket) rememberAppleTicket(appleTicket);
  }, [appleTicket]);
  const form = useForm<z.infer<typeof loginSchema>>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  async function onSubmit(values: z.infer<typeof loginSchema>) {
    await login(values.email, values.password);
  }

  return (
    <section className="w-full p-4 mx-auto">
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          {sessionExpired && (
            <div className="px-4 py-3 text-sm border rounded-md border-amber-200 bg-amber-50 text-amber-800">
              Your session has expired. Please log in again.
            </div>
          )}
          <div className="space-y-2">
            <H3 className="text-2xl font-semibold text-center">Welcome back</H3>
            <P className="text-center text-textSecondary">
              {appleTicket
                ? "Log in to connect Apple to your account"
                : "Log in to your account to continue"}
            </P>
          </div>
          <div className="space-y-4">
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel required>Email Address</FormLabel>
                  <FormControl>
                    <Input
                      type="email"
                      {...field}
                      leftIcon={
                        <Mail className="w-5 h-5 text-muted-foreground" />
                      }
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="password"
              render={({ field }) => (
                <FormItem>
                  <FormLabel required>Password</FormLabel>
                  <FormControl>
                    <Input
                      type="password"
                      {...field}
                      className="py-2"
                      isPassword
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            {/* Display error message if there is one */}
            {error ? (
              <div className="space-y-2">
                <FormError message={error} />
                {/* A sign-in that keeps failing is usually stale cookies in
                    this browser, which only clearing them fixes. */}
                <p className="text-sm text-muted-foreground">
                  Keeps happening?{" "}
                  <a
                    href="/reset-session"
                    className="font-medium text-primary underline underline-offset-2"
                  >
                    Reset sign-in and try again
                  </a>
                </p>
              </div>
            ) : (
              ""
            )}

            <section className="flex justify-end">
              <Link href="/forgot-password">
                <Button
                  variant="link"
                  size="default"
                  className="px-0 text-sm font-bold text-buttonPrimary"
                >
                  Forgot password?
                </Button>
              </Link>
            </section>

            <div className="flex justify-end">
              <Button
                type="submit"
                size="default"
                isLoading={form.formState.isSubmitting}
                className="h-12 w-full text-base"
              >
                Log In
              </Button>
            </div>
            <DividerWithText className="my-6" />
            {/* Same treatment as the signup chooser: Google's script
                renders a fixed-size tree its own width option caps at
                400px, so .google-btn-fill stretches it to match the
                button above. */}
            <div className="google-btn-fill h-12 w-full overflow-hidden">
              <GoogleAuthButton context="signin" />
            </div>
            {/* Connecting Apple needs this login, not another Apple one. */}
            {!appleTicket && <AppleAuthButton context="signin" />}
            <div className="flex items-center justify-center space-x-1 text-center text-textSecondary text-md">
              <P>Don&apos;t have an account?</P>
              <Link href="/signup">
                <Button
                  variant="link"
                  size="default"
                  className="px-0 text-sm font-bold text-buttonPrimary"
                  type="button"
                >
                  Register
                </Button>
              </Link>
            </div>
          </div>
        </form>
      </Form>
    </section>
  );
}

export default LoginForm;
