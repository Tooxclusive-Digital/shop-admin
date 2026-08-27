/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { z } from "zod";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { FormModal } from "@/shared/ui/form-modal";
import {
  Form,
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
} from "@/shared/ui/form";
import { Input } from "@/shared/ui/input";
import { RadioGroup, RadioGroupItem } from "@/shared/ui/radio-group";
import { Label } from "@/shared/ui/label";
import { P } from "@/shared/ui/typography";
import { cn } from "@/lib/utils";

import { useStoreDomains } from "../hooks/use-store-domains";
import { Store } from "../types/store.type";

// ✅ set your base domain here
const BASE_DOMAIN = "salescenta.com";

// same strict host regex you used earlier (supports multi-label TLDs)
const HOST_REGEX =
  /^(?=.{1,253}$)(?!-)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/i;

export type StoreDomainsModalProps = {
  open: boolean;
  store: Store | null;
  onClose: () => void;
};

const DomainSchema = z
  .object({
    primaryType: z.enum(["subdomain", "custom"]),
    // subdomain mode: just the label, "." + BASE_DOMAIN is appended
    primarySubdomain: z.string().trim().optional(),
    // custom mode: a full host the merchant already owns
    primaryCustomDomain: z.string().trim().optional(),
  })
  .superRefine((values, ctx) => {
    if (values.primaryType === "subdomain") {
      const sub = values.primarySubdomain ?? "";
      if (!sub) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["primarySubdomain"],
          message: "Subdomain is required",
        });
      } else if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/i.test(sub)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["primarySubdomain"],
          message: "Use letters, numbers, and hyphens only",
        });
      }
    } else {
      const custom = values.primaryCustomDomain ?? "";
      if (!custom) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["primaryCustomDomain"],
          message: "Domain is required",
        });
      } else if (!HOST_REGEX.test(normalizeDomain(custom))) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["primaryCustomDomain"],
          message: "Enter a valid domain, e.g. yourbrand.com",
        });
      }
    }
  });

type DomainFormValues = z.infer<typeof DomainSchema>;

function normalizeDomain(input: string) {
  let s = (input || "").trim().toLowerCase();
  s = s.replace(/^https?:\/\//, "");
  s = s.split("/")[0].split("?")[0].split("#")[0];
  s = s.split(":")[0];
  if (s.endsWith(".")) s = s.slice(0, -1);
  if (s.startsWith("www.")) s = s.slice(4);
  return s;
}

function normalizeSubdomainLabel(input: string) {
  return (input || "")
    .toLowerCase()
    .trim()
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9-]/g, "")
    .replace(/-+/g, "-")
    .replace(/^-+/, "")
    .replace(/-+$/, "");
}

function domainsSignature(domains: any[]) {
  return (domains ?? [])
    .filter((d) => !d?.deletedAt)
    .map((d) => `${normalizeDomain(d?.domain ?? "")}|${d?.isPrimary ? 1 : 0}`)
    .sort()
    .join(",");
}

// Extract the "label" from a primary domain if it matches BASE_DOMAIN
function extractSubdomainFromPrimary(primary: string) {
  const full = normalizeDomain(primary);
  const suffix = `.${BASE_DOMAIN}`;
  if (!full) return "";
  if (full === BASE_DOMAIN) return ""; // no subdomain
  if (full.endsWith(suffix)) {
    return full.slice(0, -suffix.length); // "example" from "example.salescenta.com"
  }
  return "";
}

// Does the current primary look like a custom (non-platform) domain?
function isCustomPrimary(primary: string) {
  const full = normalizeDomain(primary);
  return Boolean(full) && full !== BASE_DOMAIN && !full.endsWith(`.${BASE_DOMAIN}`);
}

export function StoreDomainsModal({
  open,
  store,
  onClose,
}: StoreDomainsModalProps) {
  const storeId = store?.id ?? null;

  const { domains, isLoading, fetchError, updateDomains, isSaving, saveError } =
    useStoreDomains(storeId);

  const form = useForm<DomainFormValues>({
    resolver: zodResolver(DomainSchema),
    defaultValues: {
      primaryType: "subdomain",
      primarySubdomain: "",
      primaryCustomDomain: "",
    },
    mode: "onChange",
  });

  const [submitError, setSubmitError] = useState<string | null>(null);

  const currentPrimary = useMemo(() => {
    const primary = domains.find((d) => d.isPrimary && !d.deletedAt)?.domain;
    if (primary) return primary;
    const first = domains.find((d) => !d.deletedAt)?.domain;
    return first ?? "";
  }, [domains]);

  const lastResetSigRef = useRef<string>("");

  useEffect(() => {
    if (!open) return;
    if (!storeId) return;

    const sig = `${storeId}::${domainsSignature(domains)}`;
    if (lastResetSigRef.current === sig) return;
    lastResetSigRef.current = sig;

    const custom = isCustomPrimary(currentPrimary);
    const sub = !custom && currentPrimary
      ? extractSubdomainFromPrimary(currentPrimary)
      : "";

    form.reset({
      primaryType: custom ? "custom" : "subdomain",
      primarySubdomain: normalizeSubdomainLabel(sub),
      primaryCustomDomain: custom ? normalizeDomain(currentPrimary) : "",
    });
  }, [open, storeId, domains, currentPrimary, form]);

  useEffect(() => {
    if (open) return;
    lastResetSigRef.current = "";
  }, [open]);

  const primaryType = useWatch({ control: form.control, name: "primaryType" });
  const primarySubdomain = useWatch({
    control: form.control,
    name: "primarySubdomain",
  });
  const primaryCustomDomain = useWatch({
    control: form.control,
    name: "primaryCustomDomain",
  });

  const primaryPreview = useMemo(() => {
    if (primaryType === "custom") {
      return primaryCustomDomain ? normalizeDomain(primaryCustomDomain) : "";
    }
    const sub = normalizeSubdomainLabel(primarySubdomain || "");
    return sub ? `${sub}.${BASE_DOMAIN}` : "";
  }, [primaryType, primarySubdomain, primaryCustomDomain]);

  const onSubmit = async (values: DomainFormValues) => {
    setSubmitError(null);
    if (!storeId) return;

    const primary =
      values.primaryType === "custom"
        ? normalizeDomain(values.primaryCustomDomain ?? "")
        : (() => {
            const sub = normalizeSubdomainLabel(values.primarySubdomain ?? "");
            return sub ? `${sub}.${BASE_DOMAIN}` : "";
          })();

    // final safety: primary must be a valid host per HOST_REGEX
    if (!primary || !HOST_REGEX.test(primary)) {
      setSubmitError("Enter a valid primary domain.");
      return;
    }

    const payload = {
      domains: [{ domain: primary, isPrimary: true }],
    };

    try {
      await updateDomains(payload as any);
      onClose();
    } catch (e: any) {
      console.log(e);
      setSubmitError(
        e?.response?.data?.error?.message ?? "Failed to update domains",
      );
    }
  };

  const handleClose = () => {
    setSubmitError(null);
    onClose();
  };

  return (
    <FormModal
      open={open}
      mode={"edit"}
      title={store ? `Domains — ${store.name}` : "Domains"}
      onClose={handleClose}
      onSubmit={form.handleSubmit(onSubmit)}
      isSubmitting={isSaving}
      submitLabel={isSaving ? "Saving..." : "Save domains"}
    >
      <Form {...form}>
        <div className="space-y-5">
          {isLoading ? (
            <P className="text-sm text-muted-foreground">Loading domains…</P>
          ) : fetchError ? (
            <P className="text-sm text-destructive">
              Failed to load domains: {fetchError}
            </P>
          ) : null}

          {/* Primary domain — choose free subdomain or a domain you own */}
          <FormField
            control={form.control}
            name="primaryType"
            render={({ field }) => (
              <FormItem>
                <FormLabel required>Primary domain</FormLabel>
                <FormControl>
                  <RadioGroup
                    value={field.value}
                    onValueChange={field.onChange}
                    className="grid grid-cols-1 gap-2 sm:grid-cols-2"
                  >
                    <Label
                      htmlFor="primary-type-subdomain"
                      className={cn(
                        "flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2.5 text-sm font-normal",
                        field.value === "subdomain" &&
                          "border-primary ring-1 ring-primary/30",
                      )}
                    >
                      <RadioGroupItem
                        value="subdomain"
                        id="primary-type-subdomain"
                      />
                      Free subdomain
                    </Label>
                    <Label
                      htmlFor="primary-type-custom"
                      className={cn(
                        "flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2.5 text-sm font-normal",
                        field.value === "custom" &&
                          "border-primary ring-1 ring-primary/30",
                      )}
                    >
                      <RadioGroupItem value="custom" id="primary-type-custom" />
                      Custom domain
                    </Label>
                  </RadioGroup>
                </FormControl>
              </FormItem>
            )}
          />

          {primaryType === "subdomain" ? (
            <FormField
              control={form.control}
              name="primarySubdomain"
              render={({ field }) => (
                <FormItem>
                  <FormControl>
                    <div className="flex items-stretch rounded-lg border bg-muted/20 overflow-hidden">
                      <Input
                        placeholder="e.g. mybrand"
                        value={field.value ?? ""}
                        className="border-0 bg-transparent focus-visible:ring-0 focus-visible:ring-offset-0"
                        onChange={(e) =>
                          field.onChange(normalizeSubdomainLabel(e.target.value))
                        }
                        onBlur={() => field.onBlur()}
                      />
                      <div className="flex items-center px-3 text-sm text-muted-foreground border-l bg-background">
                        .{BASE_DOMAIN}
                      </div>
                    </div>
                  </FormControl>
                  <P className="text-sm text-muted-foreground mt-1">
                    Your storefront will resolve at{" "}
                    <span className="font-medium">subdomain.{BASE_DOMAIN}</span>.
                  </P>
                  <FormMessage />
                </FormItem>
              )}
            />
          ) : (
            <FormField
              control={form.control}
              name="primaryCustomDomain"
              render={({ field }) => (
                <FormItem>
                  <FormControl>
                    <Input
                      placeholder="e.g. yourbrand.com"
                      value={field.value ?? ""}
                      onChange={(e) => field.onChange(e.target.value)}
                      onBlur={() => field.onBlur()}
                    />
                  </FormControl>
                  <P className="text-sm text-muted-foreground mt-1">
                    Use a domain you already own — it doesn&apos;t need to go
                    through {BASE_DOMAIN}. Our team will follow up with the
                    DNS records to point it at your storefront.
                  </P>
                  <FormMessage />
                </FormItem>
              )}
            />
          )}

          {/* Live preview */}
          <div className="rounded-lg border bg-muted/30 p-3 text-xs">
            <div className="font-semibold mb-1">What will be saved</div>
            <div>
              <span className="text-muted-foreground">Primary:</span>{" "}
              <span className="font-medium">
                {primaryPreview || "—"}
              </span>
            </div>
          </div>

          {(saveError || submitError) && (
            <P className="text-sm text-destructive">
              {submitError ?? saveError}
            </P>
          )}
        </div>
      </Form>
    </FormModal>
  );
}
