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
import DividerWithText from "@/shared/ui/divider-with-text";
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
import { MARKET_COUNTRIES } from "@/shared/config/market-countries.config";

function RegisterForm() {
  const { register, error } = useRegister();
  const [stage, setStage] = useState<0 | 1>(0);
  const searchParams = useSearchParams();
  const googleTicket = searchParams.get("gticket");
  const isGoogle = !!googleTicket;

  const form = useForm<RegisterValues>({
    resolver: zodResolver(RegisterSchema),
    defaultValues: {
      firstName: "",
      lastName: "",
      email: "",
      password: "",
      passwordConfirmation: "",
      companyName: "",
      country: "Nigeria",
      terms: true,
      allowMarketingEmails: true,
    },
    mode: "onSubmit",
    shouldUnregister: false,
  });

  // Google signup: identity comes from the verified ticket — prefill the
  // profile fields and satisfy the schema's password requirement with a
  // throwaway value (the backend ignores it and generates its own).
  useEffect(() => {
    if (!isGoogle) return;
    form.setValue("email", searchParams.get("gemail") ?? "");
    form.setValue("firstName", searchParams.get("gfirst") ?? "");
    form.setValue("lastName", searchParams.get("glast") ?? "");
    const filler = `G!${googleTicket?.slice(-14) ?? "google-signup"}a1`;
    form.setValue("password", filler);
    form.setValue("passwordConfirmation", filler);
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
    await register(values, googleTicket ?? undefined);
  }

  const { control } = form;

  return (
    <section className="w-full max-w-lg p-4 mx-auto">
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-3">
          <div>
            <H3 className="text-center">Create your account</H3>
          </div>

          {/* Simple stage indicator */}
          {!isGoogle && (
            <Progress value={stage === 0 ? 50 : 100} className="w-full h-2" />
          )}

          <div className="space-y-1">
            {stage === 0 && (
              <P className="mx-auto text-sm text-center text-textSecondary">
                Start your 14-day free trial. No credit card required.
              </P>
            )}
            {stage === 1 && (
              <P className="mx-auto text-sm text-center text-textSecondary">
                Choose a secure password for your account.
              </P>
            )}
          </div>

          {stage === 0 ? (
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
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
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
                      <Select onValueChange={field.onChange} value={field.value}>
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
              </div>

              <div className="mb-6 space-y-2">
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
                            Send me product updates and occasional marketing
                            emails.
                          </label>
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {isGoogle && error ? <FormError message={error} /> : null}

              <div className="flex justify-end gap-3">
                <Button
                  type="button"
                  size="default"
                  onClick={handleNext}
                  isLoading={form.formState.isSubmitting}
                >
                  {isGoogle ? "Start your 14 days free trial" : "Next"}
                </Button>
              </div>

              {!isGoogle && (
                <>
                  <DividerWithText className="my-6" />
                  <GoogleAuthButton context="signup" />
                </>
              )}
            </>
          ) : (
            <div className="space-y-6">
              <DividerWithText className="my-6" text="Password" />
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

              <FormField
                control={control}
                name="passwordConfirmation"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel required>Confirm Password</FormLabel>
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
                <Button type="button" variant="secondary" size="default" onClick={handleBack}>
                  Back
                </Button>
                <Button type="submit" size="default" isLoading={form.formState.isSubmitting}>
                  Start your 14 days free trial
                </Button>
              </div>
            </div>
          )}

          <P className="text-sm text-right text-textSecondary">
            Already have an Account?{" "}
            <Link href="/login">
              <Button
                variant="link"
                size="default"
                className="px-0 font-bold text-buttonPrimary"
              >
                Login
              </Button>
            </Link>
          </P>
        </form>
      </Form>
    </section>
  );
}

export default RegisterForm;
