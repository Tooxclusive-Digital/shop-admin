"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  SetupStoreSchema,
  SetupStoreFormValues,
} from "../schema/setup-store.schema";
import { normalizeHost } from "../lib/domain";
import {
  useCompleteSetup,
  useCreateStoreWithDomains,
} from "../hooks/use-setup";
import { useSession } from "next-auth/react";
import { slugify } from "@/shared/utils/slugify";
import { cn } from "@/lib/utils";

import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/shared/ui/form";
import { Input } from "@/shared/ui/input";
import { Button } from "@/shared/ui/button";
import { Checkbox } from "@/shared/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import {
  MARKET_COUNTRIES,
  currencyForCountry,
} from "@/shared/config/market-countries.config";

const BASE_DOMAIN = "salescenta.com";

const QUOTES = [
  {
    text: "The secret of getting ahead is getting started.",
    author: "Mark Twain",
  },
  {
    text: "Chase the vision, not the money; the money will end up following you.",
    author: "Tony Hsieh",
  },
  {
    text: "The best time to start was yesterday. The next best time is now.",
    author: "Proverb",
  },
  {
    text: "Your most unhappy customers are your greatest source of learning.",
    author: "Bill Gates",
  },
  {
    text: "Don't watch the clock; do what it does. Keep going.",
    author: "Sam Levenson",
  },
  {
    text: "Success usually comes to those who are too busy to be looking for it.",
    author: "Henry David Thoreau",
  },
];

const CURRENCY_META = {
  GBP: { label: "GBP", symbol: "£", flag: "🇬🇧" },
  USD: { label: "USD", symbol: "$", flag: "🇺🇸" },
  CAD: { label: "CAD", symbol: "$", flag: "🇨🇦" },
} as const;
type SupportedCurrency = keyof typeof CURRENCY_META;

const TOTAL_STEPS = 3;

type DomainStatus = "idle" | "checking" | "available" | "taken";

function useDomainAvailability(fullDomain: string): DomainStatus {
  const [status, setStatus] = useState<DomainStatus>("idle");
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (timerRef.current) clearTimeout(timerRef.current);

    if (!fullDomain) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setStatus("idle");
      return;
    }

    setStatus("checking");
    timerRef.current = setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/setup/check-domain?domain=${encodeURIComponent(fullDomain)}`,
        );
        const data = await res.json();
        setStatus(data.available ? "available" : "taken");
      } catch {
        setStatus("idle");
      }
    }, 500);

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [fullDomain]);

  return status;
}

function QuotePanel() {
  const [index, setIndex] = useState(0);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const id = setInterval(() => {
      setVisible(false);
      setTimeout(() => {
        setIndex((i) => (i + 1) % QUOTES.length);
        setVisible(true);
      }, 400);
    }, 6000);
    return () => clearInterval(id);
  }, []);

  const q = QUOTES[index];

  return (
    <div className="relative flex-col justify-between flex-1 hidden p-12 overflow-hidden text-white lg:flex">
      {/* Background image */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="https://centa-hr.s3.eu-west-3.amazonaws.com/companies/019b40f4-a8f1-7b26-84d0-45069767fa8c/stores/019b40f5-7fce-7d21-b580-8724aa347d2b/media/files/tmp/019f28f4-809e-79d7-befc-85cac86a1b75-store_hero.png"
        alt=""
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[80%] h-[80%] object-contain"
      />
      {/* Dark overlay */}
      <div className="absolute inset-0 bg-black/75" />

      {/* Content */}
      <div className="relative text-xl font-bold tracking-tight">salescenta</div>

      <div
        className="relative max-w-xl space-y-4 transition-opacity duration-400"
        style={{ opacity: visible ? 1 : 0 }}
      >
        <p className="text-3xl font-medium leading-snug">
          &ldquo;{q.text}&rdquo;
        </p>
        <p className="text-sm text-white/60">— {q.author}</p>
      </div>

      <div className="relative space-y-2">
        <p className="text-xs tracking-widest uppercase text-white/40">
          Trusted by growing businesses
        </p>
        <div className="flex gap-2">
          {QUOTES.map((_, i) => (
            <span
              key={i}
              className={cn(
                "inline-block h-1 rounded-full transition-all duration-300",
                i === index ? "w-6 bg-white" : "w-2 bg-white/30",
              )}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

function StepIndicator({ step }: { step: number }) {
  return (
    <div className="flex items-center gap-2 mb-8">
      {Array.from({ length: TOTAL_STEPS }).map((_, i) => (
        <div key={i} className="flex items-center gap-2">
          <div
            className={cn(
              "h-2 rounded-full transition-all duration-300",
              i < step
                ? "w-6 bg-primary"
                : i === step - 1
                  ? "w-8 bg-primary"
                  : "w-4 bg-muted",
            )}
          />
        </div>
      ))}
      <span className="ml-1 text-xs text-muted-foreground">
        Step {step} of {TOTAL_STEPS}
      </span>
    </div>
  );
}

const STEP_TITLES = [
  { title: "Set up your store", sub: "Choose a name and your store URL." },
  {
    title: "Where you sell",
    sub: "Choose your primary market. Add more currencies if you sell internationally.",
  },
  {
    title: "About your business",
    sub: "Help us personalise your experience. All optional.",
  },
];

export default function SetupClient() {
  const router = useRouter();
  const { data: session, status: sessionStatus } = useSession();
  const createStore = useCreateStoreWithDomains();
  const completeSetup = useCompleteSetup();


  const [step, setStep] = useState(1);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const form = useForm<SetupStoreFormValues>({
    resolver: zodResolver(SetupStoreSchema),
    defaultValues: {
      name: "",
      slug: "",
      defaultCurrency: "NGN",
      defaultLocale: "en-NG",
      isActive: true,
      domains: [{ domain: "", isPrimary: true }],
      supportedCurrencies: [],
      companySize: undefined,
      industry: "",
      useCase: undefined,
    },
    mode: "onSubmit",
  });

  const { handleSubmit, control, setValue, getValues, formState } = form;
  const isSubmitting = formState.isSubmitting;

  const watchedName = useWatch({ control, name: "name" });
  const watchedIndustry = useWatch({ control, name: "industry" });
  const watchedDefaultCurrency = useWatch({ control, name: "defaultCurrency" });
  const watchedDomain = useWatch({
    control,
    name: "domains.0.domain" as never,
  }) as string;
  const domainStatus = useDomainAvailability(watchedDomain ?? "");

  useEffect(() => {
    setValue("slug", slugify(watchedName || ""), {
      shouldDirty: true,
      shouldValidate: true,
    });
  }, [watchedName, setValue]);

  // If the primary market changes to a currency already toggled on as an
  // "additional" one, drop it from that list — it's redundant now.
  useEffect(() => {
    const current = getValues("supportedCurrencies") ?? [];
    if (!watchedDefaultCurrency || !current.includes(watchedDefaultCurrency as never))
      return;
    setValue(
      "supportedCurrencies",
      current.filter((c) => c !== watchedDefaultCurrency) as never,
      { shouldDirty: true },
    );
  }, [watchedDefaultCurrency, getValues, setValue]);

  const next = async () => {
    let fields: (keyof SetupStoreFormValues)[] = [];
    if (step === 1) fields = ["name", "slug", "domains"];
    const valid = await form.trigger(fields);
    if (valid && (step !== 1 || domainStatus === "available"))
      setStep((s) => s + 1);
  };

  const onSubmit = async (values: SetupStoreFormValues) => {
    setSubmitError(null);

    const domains = (values.domains || [])
      .map((d) => ({
        domain: normalizeHost(d.domain),
        isPrimary: !!d.isPrimary,
      }))
      .filter((d) => !!d.domain);

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const payload: any = {
      ...values,
      slug: values.slug?.trim() || slugify(values.name),
      domains,
    };

    if (!payload.industry?.trim()) delete payload.industry;
    if (!payload.companySize) delete payload.companySize;
    if (!payload.useCase) delete payload.useCase;

    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const res: any = await createStore(payload, (msg) =>
        setSubmitError(msg ?? "Failed to create store"),
      );
      const storeId = res?.store?.id ?? res?.data?.store?.id;
      if (storeId) {
        await completeSetup({});
        router.push("/dashboard");
      } else if (res !== undefined) {
        setSubmitError(
          "Store created but could not confirm. Please try again.",
        );
      }
    } catch (e: unknown) {
      setSubmitError((e as Error)?.message ?? "Failed to create store");
    }
  };

  const { title, sub } = STEP_TITLES[step - 1];

  return (
    <div className="flex min-h-screen">
      {/* Left — form */}
      <div className="flex items-center justify-center flex-1 p-8 bg-white">
        <div className="w-full max-w-md">
          <StepIndicator step={step} />

          <div className="mb-6 space-y-1">
            <h1 className="text-2xl font-semibold">{title}</h1>
            <p className="text-sm text-muted-foreground">{sub}</p>
          </div>

          <Form {...form}>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
              {/* ── Step 1: Store basics ── */}
              {step === 1 && (
                <>
                  <FormField
                    control={control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Store name</FormLabel>
                        <FormControl>
                          <Input
                            placeholder="e.g. Serene Store"
                            {...field}
                            value={field.value ?? ""}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={control}
                    name={"domains.0.domain" as never}
                    render={({ field }) => {
                      const full = String(field.value ?? "");
                      const suffix = `.${BASE_DOMAIN}`;
                      const subdomain = full.endsWith(suffix)
                        ? full.slice(0, -suffix.length)
                        : full;

                      const setFullHost = (raw: string) => {
                        const sub = raw
                          .toLowerCase()
                          .trim()
                          .replace(/\s+/g, "-")
                          .replace(/[^a-z0-9-]/g, "")
                          .replace(/-+/g, "-")
                          .replace(/^-+/, "")
                          .replace(/-+$/, "");
                        field.onChange(sub ? `${sub}.${BASE_DOMAIN}` : "");
                        setValue("domains.0.isPrimary" as never, true as never);
                      };

                      return (
                        <FormItem>
                          <FormLabel>Store URL</FormLabel>
                          <FormControl>
                            <div className="flex items-stretch overflow-hidden border rounded-lg">
                              <Input
                                value={subdomain}
                                placeholder="yourstore"
                                className="border-0 rounded-none focus-visible:ring-0 focus-visible:ring-offset-0"
                                onChange={(e) => setFullHost(e.target.value)}
                                onBlur={() => {
                                  field.onBlur();
                                  const normalized = normalizeHost(
                                    String(
                                      getValues("domains.0.domain" as never) ??
                                        "",
                                    ),
                                  );
                                  setValue(
                                    "domains.0.domain" as never,
                                    normalized as never,
                                    { shouldDirty: true, shouldValidate: true },
                                  );
                                }}
                              />
                              <div className="flex items-center px-3 text-sm font-medium border-l bg-muted text-muted-foreground shrink-0">
                                .{BASE_DOMAIN}
                              </div>
                            </div>
                          </FormControl>
                          {field.value ? (
                            <div className="flex items-center gap-1.5 text-xs">
                              {domainStatus === "checking" && (
                                <span className="text-muted-foreground">
                                  Checking availability…
                                </span>
                              )}
                              {domainStatus === "available" && (
                                <>
                                  <span className="inline-block w-1.5 h-1.5 rounded-full bg-green-500" />
                                  <span className="font-medium text-green-600">
                                    {String(field.value)} is available
                                  </span>
                                </>
                              )}
                              {domainStatus === "taken" && (
                                <>
                                  <span className="inline-block w-1.5 h-1.5 rounded-full bg-destructive" />
                                  <span className="font-medium text-destructive">
                                    {String(field.value)} is already taken
                                  </span>
                                </>
                              )}
                            </div>
                          ) : null}
                          <FormMessage />
                        </FormItem>
                      );
                    }}
                  />
                </>
              )}

              {/* ── Step 2: Currencies ── */}
              {step === 2 && (
                <>
                  <FormField
                    control={control}
                    name="defaultCurrency"
                    render={({ field }) => {
                      const selectedCountry = MARKET_COUNTRIES.find(
                        (c) => c.currency === field.value,
                      )?.value;

                      return (
                        <FormItem>
                          <FormLabel>Primary market</FormLabel>
                          <Select
                            onValueChange={(country) =>
                              field.onChange(currencyForCountry(country))
                            }
                            value={selectedCountry ?? "Nigeria"}
                          >
                            <FormControl>
                              <SelectTrigger size="default">
                                <SelectValue placeholder="Select a country" />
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
                          <FormDescription>
                            {field.value
                              ? `Your store's prices will be shown in ${field.value}.`
                              : "This sets the currency your store's prices are shown in."}
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      );
                    }}
                  />

                  <FormField
                    control={control}
                    name={"supportedCurrencies" as never}
                    render={({ field }) => {
                      const allOptions: SupportedCurrency[] = [
                        "GBP",
                        "USD",
                        "CAD",
                      ];
                      // Don't offer the primary market's own currency as an
                      // "additional" one — redundant (e.g. picking UK as
                      // primary already means GBP).
                      const options = allOptions.filter(
                        (code) => code !== watchedDefaultCurrency,
                      );
                      const current: SupportedCurrency[] = (
                        Array.isArray(field.value) ? field.value : []
                      ).filter((code) => code !== watchedDefaultCurrency);
                      const toggle = (
                        code: SupportedCurrency,
                        checked: boolean,
                      ) => {
                        const next = checked
                          ? Array.from(new Set([...current, code]))
                          : current.filter((x) => x !== code);
                        field.onChange(next);
                      };

                      return (
                        <FormItem>
                          <FormLabel>Additional currencies</FormLabel>
                          <FormDescription>
                            Optional — for display or international sales.
                          </FormDescription>
                          <div className="grid grid-cols-3 gap-3 pt-1">
                            {options.map((code) => {
                              const meta = CURRENCY_META[code];
                              const checked = current.includes(code);
                              return (
                                <label
                                  key={code}
                                  className={cn(
                                    "flex flex-col items-center gap-2 rounded-xl border p-3 text-sm cursor-pointer select-none transition-colors",
                                    checked
                                      ? "border-primary ring-1 ring-primary/30 bg-primary/5"
                                      : "hover:bg-muted/40",
                                  )}
                                >
                                  <span className="text-2xl">{meta.flag}</span>
                                  <div className="leading-tight text-center">
                                    <div className="font-medium">
                                      {meta.label}
                                    </div>
                                    <div className="text-xs text-muted-foreground">
                                      {meta.symbol}
                                    </div>
                                  </div>
                                  <Checkbox
                                    checked={checked}
                                    onCheckedChange={(v) => toggle(code, !!v)}
                                    aria-label={`Toggle ${meta.label}`}
                                  />
                                </label>
                              );
                            })}
                          </div>
                          <FormMessage />
                        </FormItem>
                      );
                    }}
                  />
                </>
              )}

              {/* ── Step 3: About your business ── */}
              {step === 3 && (
                <>
                  <FormField
                    control={control}
                    name="companySize"
                    render={({ field }) => {
                      const options = [
                        { value: "solo", label: "Just me" },
                        { value: "2-10", label: "2–10" },
                        { value: "11-50", label: "11–50" },
                        { value: "51-200", label: "51–200" },
                        { value: "200+", label: "200+" },
                      ] as const;
                      return (
                        <FormItem>
                          <FormLabel>Team size</FormLabel>
                          <div className="flex flex-wrap gap-2 pt-1">
                            {options.map((opt) => {
                              const checked = field.value === opt.value;
                              return (
                                <button
                                  key={opt.value}
                                  type="button"
                                  onClick={() =>
                                    field.onChange(
                                      checked ? undefined : opt.value,
                                    )
                                  }
                                  className={cn(
                                    "rounded-full border px-4 py-1.5 text-sm transition-colors",
                                    checked
                                      ? "border-primary bg-primary text-primary-foreground"
                                      : "border-border hover:bg-muted",
                                  )}
                                >
                                  {opt.label}
                                </button>
                              );
                            })}
                          </div>
                          <FormMessage />
                        </FormItem>
                      );
                    }}
                  />

                  <FormField
                    control={control}
                    name="industry"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Industry</FormLabel>
                        <Select
                          value={field.value ?? ""}
                          onValueChange={(v) => field.onChange(v || undefined)}
                        >
                          <FormControl>
                            <SelectTrigger size="default">
                              <SelectValue placeholder="Select…" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="fashion">Fashion</SelectItem>
                            <SelectItem value="food">
                              Food & Beverage
                            </SelectItem>
                            <SelectItem value="beauty">Beauty</SelectItem>
                            <SelectItem value="electronics">
                              Electronics
                            </SelectItem>
                            <SelectItem value="home">Home & Living</SelectItem>
                            <SelectItem value="services">Services</SelectItem>
                            <SelectItem value="health">
                              Health & Wellness
                            </SelectItem>
                            <SelectItem value="other">Other</SelectItem>
                          </SelectContent>
                        </Select>
                        {watchedIndustry === "other" && (
                          <FormField
                            control={control}
                            name={"industryOther" as never}
                            render={({ field: f }) => (
                              <FormItem className="mt-2">
                                <FormControl>
                                  <Input
                                    placeholder="Type your industry…"
                                    {...f}
                                    value={f.value ?? ""}
                                  />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        )}
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={control}
                    name="useCase"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Primary use case</FormLabel>
                        <Select
                          value={field.value ?? ""}
                          onValueChange={(v) => field.onChange(v || undefined)}
                        >
                          <FormControl>
                            <SelectTrigger size="default">
                              <SelectValue placeholder="Select…" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="online-store">
                              Online store
                            </SelectItem>
                            <SelectItem value="catalog">
                              Catalog / showcase
                            </SelectItem>
                            <SelectItem value="booking">Bookings</SelectItem>
                            <SelectItem value="subscriptions">
                              Subscriptions
                            </SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </>
              )}

              {submitError && (
                <div className="p-3 text-sm border rounded-md border-destructive/40 bg-destructive/5 text-destructive">
                  {submitError}
                </div>
              )}

              {/* Actions */}
              <div className="flex items-center justify-between pt-2">
                {step > 1 ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="default"
                    onClick={() => setStep((s) => s - 1)}
                  >
                    Back
                  </Button>
                ) : (
                  <div />
                )}

                {step < TOTAL_STEPS ? (
                  <Button
                    type="button"
                    size="default"
                    onClick={next}
                    disabled={
                      step === 1 &&
                      (domainStatus === "checking" || domainStatus === "taken")
                    }
                  >
                    {step === 1 && domainStatus === "checking"
                      ? "Checking…"
                      : "Continue"}
                  </Button>
                ) : (
                  <Button
                    type="submit"
                    size="default"
                    disabled={isSubmitting || sessionStatus === "loading"}
                  >
                    {isSubmitting
                      ? "Setting up…"
                      : sessionStatus === "loading"
                        ? "Loading…"
                        : "Launch my store"}
                  </Button>
                )}
              </div>
            </form>
          </Form>
        </div>
      </div>

      {/* Right — quotes */}
      <QuotePanel />
    </div>
  );
}
