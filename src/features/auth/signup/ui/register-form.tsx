"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import Link from "next/link";
import { Mail } from "lucide-react";
import { H3, P } from "@/shared/ui/typography";
import {
  RegisterSchema,
  RegisterValues,
} from "@/features/auth/signup/model/register.schema";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/shared/ui/form";
import { Input } from "@/shared/ui/input";
import FormError from "@/shared/ui/form-error";
import { Button } from "@/shared/ui/button";
import { Checkbox } from "@/shared/ui/checkbox";
import { Progress } from "@/shared/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { useRegister } from "../model/useRegister";
import { GoogleAuthButton } from "@/features/auth/google/google-auth-button";
import { AppleAuthButton } from "@/features/auth/apple/apple-auth-button";
import { MARKET_COUNTRIES } from "@/shared/config/market-countries.config";

/**
 * Kept short deliberately — these sit in a third of the form's width,
 * so "Selling products online" would truncate where "Online store"
 * does not. The value strings match the backend's COMPANY_USE_CASES.
 */
const USE_CASES = [
  { value: "online-store", label: "Online store" },
  { value: "booking", label: "Bookings" },
  { value: "catalog", label: "Catalogue" },
  { value: "subscriptions", label: "Subscriptions" },
] as const;

function RegisterForm() {
  const { register, error } = useRegister();
  const searchParams = useSearchParams();
  const googleTicket = searchParams.get("gticket");
  const appleTicket = searchParams.get("aticket");
  // Google or Apple signup: identity comes from the provider's ticket, so
  // there's no password step. (Named isGoogle before Apple existed.)
  const provider: "google" | "apple" | null = googleTicket
    ? "google"
    : appleTicket
      ? "apple"
      : null;
  const ticket = googleTicket ?? appleTicket;
  const isGoogle = !!provider;
  const isApple = provider === "apple";
  // Apple's Hide My Email: a relay address Apple forwards to them.
  const applePrivateEmail = isApple && searchParams.get("aprivate") === "1";

  // -1 is the method chooser, shown first. Google's redirect comes back
  // with a ticket and the profile already known, so that path starts at
  // the form instead — asking it to choose a method again would be
  // asking a question it has just answered.
  const [stage, setStage] = useState<-1 | 0 | 1>(isGoogle ? 0 : -1);

  const form = useForm<RegisterValues>({
    resolver: zodResolver(RegisterSchema),
    defaultValues: {
      firstName: "",
      lastName: "",
      email: "",
      password: "",
      companyName: "",
      country: "Nigeria",
      useCase: undefined,
      terms: true,
      allowMarketingEmails: true,
    },
    mode: "onSubmit",
    shouldUnregister: false,
  });

  // Google or Apple signup: identity comes from the verified ticket —
  // prefill the profile fields and satisfy the schema's password
  // requirement with a throwaway value (the backend ignores it and
  // generates its own).
  useEffect(() => {
    if (!isGoogle) return;
    const p = isApple ? "a" : "g";
    form.setValue("email", searchParams.get(`${p}email`) ?? "");
    form.setValue("firstName", searchParams.get(`${p}first`) ?? "");
    form.setValue("lastName", searchParams.get(`${p}last`) ?? "");
    const filler = `G!${ticket?.slice(-14) ?? "social-signup"}a1`;
    form.setValue("password", filler);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isGoogle]);

  async function handleNext() {
    const valid = await form.trigger([
      "firstName",
      "lastName",
      "email",
      "companyName",
      "country",
      "terms",
    ]);
    if (!valid) return;
    if (isGoogle) {
      // no password step for Google signups — submit directly
      await form.handleSubmit(onSubmit)();
      return;
    }
    setStage(1);
  }

  function handleBack() {
    setStage(0);
  }

  async function onSubmit(values: RegisterValues) {
    await register(
      values,
      ticket && provider ? { ticket, provider } : undefined,
    );
  }

  const { control } = form;

  return (
    <section className="w-full p-4 mx-auto">
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-3">
          {/* Simple stage indicator — above the heading, so the whole
              block reads as one unit rather than the bar splitting the
              title from its subtitle. */}
          {!isGoogle && stage >= 0 && (
            <Progress value={stage === 0 ? 50 : 100} className="w-full h-2" />
          )}

          <div>
            <H3 className="text-center">Run your business properly</H3>
          </div>

          <div className="space-y-1">
            {stage <= 0 && (
              <P className="mx-auto text-sm text-center text-textSecondary">
                Fourteen days free, or take 30% off today. No card needed either
                way.
              </P>
            )}
            {stage === 1 && (
              <P className="mx-auto text-sm text-center text-textSecondary">
                Choose a secure password for your account.
              </P>
            )}
          </div>

          {stage === -1 ? (
            /* Method chooser. The Google button used to sit below the
               submit behind an "OR" divider — offering an alternative to
               work the merchant had already done. Asked first, it is a
               real choice. */
            <div className="space-y-3 pt-2">
              {/* Email first and in the primary style: it is the path we
                  control end to end, and the one most merchants take. */}
              <Button
                type="button"
                className="h-12 w-full text-base"
                onClick={() => setStage(0)}
              >
                <Mail className="size-5" />
                Continue with email
              </Button>

              {/* Google's script renders a div with inline styles fixed
                  at 40px, and ignores both a height prop and a CSS
                  override. Scaling is the only thing it cannot defeat:
                  48/40 = 1.2, with the wrapper's own height set to the
                  scaled result so it does not overlap what follows. */}
              {/* Google's script renders a fixed-size div it will not
                  let CSS resize, and its own `width` option caps at
                  400px — narrower than this form. So the wrapper scales
                  it on both axes instead: h-12 to match the button
                  above, and the child stretched horizontally to fill.
                  See google-auth-button.tsx for the render call. */}
              <div className="google-btn-fill h-12 w-full overflow-hidden">
                <GoogleAuthButton context="signup" />
              </div>
              <AppleAuthButton context="signup" />
            </div>
          ) : stage === 0 ? (
            <>
              {/* Step 1: User + company + terms + marketing */}
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <FormField
                  control={control}
                  name="firstName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel required>First Name</FormLabel>
                      <FormControl>
                        <Input type="text" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={control}
                  name="lastName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel required>Last Name</FormLabel>
                      <FormControl>
                        <Input type="text" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel required>Email Address</FormLabel>
                    <FormControl>
                      <Input
                        type="email"
                        {...field}
                        disabled={isGoogle}
                        leftIcon={
                          <Mail className="w-5 h-5 text-muted-foreground" />
                        }
                      />
                    </FormControl>
                    {applePrivateEmail && (
                      <P className="text-xs text-textSecondary">
                        Apple is hiding your email. Mail sent here reaches you
                        through Apple.
                      </P>
                    )}
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <FormField
                  control={control}
                  name="companyName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel required>Company Name</FormLabel>
                      <FormControl>
                        <Input type="text" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={control}
                  name="country"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel required>Country</FormLabel>
                      <Select
                        onValueChange={field.onChange}
                        value={field.value}
                      >
                        <FormControl>
                          <SelectTrigger size="default">
                            <SelectValue placeholder="Select country" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {MARKET_COUNTRIES.map((option) => (
                            <SelectItem key={option.value} value={option.value}>
                              {option.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={control}
                  name="useCase"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel required>Using this for</FormLabel>
                      <Select
                        onValueChange={field.onChange}
                        value={field.value}
                      >
                        <FormControl>
                          <SelectTrigger size="default">
                            <SelectValue placeholder="Select" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {USE_CASES.map((option) => (
                            <SelectItem key={option.value} value={option.value}>
                              {option.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {/* Side by side: two short consents do not need a row each, and
                  gap-x/gap-y means they still stack on a narrow viewport
                  rather than crushing together. */}
              <div className="mb-6 flex flex-wrap items-center gap-x-6 gap-y-2">
                <FormField
                  control={control}
                  name="terms"
                  render={({ field }) => (
                    <FormItem>
                      <FormControl>
                        <div className="flex items-center space-x-2">
                          <Checkbox
                            id="terms"
                            checked={field.value}
                            onCheckedChange={(checked) =>
                              field.onChange(!!checked)
                            }
                          />
                          <label
                            htmlFor="terms"
                            className="text-sm font-medium leading-none text-textPrimary peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                          >
                            I accept the{" "}
                            <Link href="/privacy">
                              <Button
                                variant="link"
                                size="default"
                                className="px-0 font-bold text-buttonPrimary"
                              >
                                Privacy Policy
                              </Button>
                            </Link>
                          </label>
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={control}
                  name="allowMarketingEmails"
                  render={({ field }) => (
                    <FormItem>
                      <FormControl>
                        <div className="flex items-center space-x-2">
                          <Checkbox
                            id="allowMarketingEmails"
                            checked={field.value}
                            onCheckedChange={(checked) =>
                              field.onChange(!!checked)
                            }
                          />
                          <label
                            htmlFor="allowMarketingEmails"
                            className="text-sm leading-none text-textSecondary peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                          >
                            I&apos;d like to receive business tips from
                            Salescenta
                          </label>
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {isGoogle && error ? <FormError message={error} /> : null}

              {/* Full width rather than a small right-aligned button:
                  this is the only action on the step, and a signup form
                  should not make its primary control the smallest thing
                  on the page. */}
              <div className="flex gap-3">
                <Button
                  type="button"
                  size="default"
                  className="h-12 w-full text-base"
                  onClick={handleNext}
                  isLoading={form.formState.isSubmitting}
                >
                  {isGoogle ? "Create account" : "Continue"}
                </Button>
              </div>

              {/* Hide My Email never matches an existing account by
                  address, so someone who already has one connects
                  Apple to it by logging in (see pending-apple-link). */}
              {isApple && appleTicket && (
                <P className="text-center text-sm text-textSecondary">
                  Already use SalesCenta?{" "}
                  <Link
                    href={`/login?aticket=${encodeURIComponent(appleTicket)}`}
                    className="font-medium text-primary underline underline-offset-2"
                  >
                    Log in to connect Apple
                  </Link>
                </P>
              )}

              {/* Not shown for Google or Apple: that path never saw the
                  chooser, so "back" would take it somewhere it has not
                  been. */}
              {!isGoogle && (
                <button
                  type="button"
                  onClick={() => setStage(-1)}
                  className="mx-auto block text-xs text-textSecondary underline"
                >
                  Use a different sign-up method
                </button>
              )}
            </>
          ) : (
            <div className="space-y-6">
              <FormField
                control={control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel required>Password</FormLabel>
                    <FormControl>
                      <Input
                        type="password"
                        {...field}
                        className="py-4"
                        isPassword
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* API/server error on final submit */}
              {error ? <FormError message={error} /> : null}

              <div className="flex justify-between">
                <Button
                  type="button"
                  variant="secondary"
                  size="default"
                  onClick={handleBack}
                >
                  Back
                </Button>
                <Button
                  type="submit"
                  size="default"
                  isLoading={form.formState.isSubmitting}
                >
                  Create account
                </Button>
              </div>
            </div>
          )}

          <P className="text-sm text-center text-textSecondary">
            Already have an account?{" "}
            <Link href="/login">
              <Button
                variant="link"
                size="default"
                className="px-0 font-bold text-buttonPrimary"
              >
                Log in
              </Button>
            </Link>
          </P>
        </form>
      </Form>
    </section>
  );
}

export default RegisterForm;
