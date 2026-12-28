// features/campaigns/components/email-sender-config-client.tsx
"use client";

import { AppImage } from "@/shared/ui/app-image";
import { useEffect } from "react";
import { useSession } from "next-auth/react";
import { useForm } from "react-hook-form";
import { Mail } from "lucide-react";
import { zodResolver } from "@hookform/resolvers/zod";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import PageHeader from "@/shared/ui/page-header";
import Loading from "@/shared/ui/loading";
import { EmptyState } from "@/shared/ui/empty-state";
import { SettingsGroup, SettingsHint } from "@/shared/ui/settings-group";
import { Button } from "@/shared/ui/button";
import { useDone } from "@/shared/hooks/use-done";
import { FormActionBar } from "@/shared/ui/form-action-bar";
import { Input } from "@/shared/ui/input";
import {
  Form,
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
} from "@/shared/ui/form";
import { toast } from "sonner";
import {
  useGetEmailSenderConfig,
  useUpsertEmailSenderConfig,
} from "../hooks/use-email-sender-config";
import {
  EmailSenderConfigSchema,
  type EmailSenderConfigValues,
} from "../schema/email-sender-config.schema";
import type { SocialLinks } from "../types/email-sender-config.types";
import { CampaignImageUpload } from "@/features/marketing/campaigns/ui/campaign-image-upload";
import { FaTwitter, FaFacebook, FaInstagram, FaYoutube } from "react-icons/fa";

export function EmailSenderConfigClient() {
  const { data: session, status: authStatus } = useSession();
  const axios = useAxiosAuth();
  const { activeStoreId } = useStoreScope();

  const { data: config, isLoading } = useGetEmailSenderConfig(
    session,
    axios,
    activeStoreId,
  );
  const upsert = useUpsertEmailSenderConfig(session, axios, activeStoreId);

  const form = useForm<EmailSenderConfigValues>({
    resolver: zodResolver(EmailSenderConfigSchema),
    defaultValues: {
      fromEmail: "",
      fromName: "",
      logoUrl: null,
      brandColor: "#111111",
      companyAddress: null,
      footerTagline: null,
      twitter: null,
      facebook: null,
      instagram: null,
      youtube: null,
    },
  });

  // ── Populate form when config loads, or reset to defaults when the
  // active store has no saved config yet (e.g. after switching stores) ──
  useEffect(() => {
    if (isLoading) return;

    if (!config) {
      form.reset({
        fromEmail: "",
        fromName: "",
        logoUrl: null,
        brandColor: "#111111",
        companyAddress: null,
        footerTagline: null,
        twitter: null,
        facebook: null,
        instagram: null,
        youtube: null,
      });
      return;
    }

    let social: SocialLinks = {};
    try {
      if (config.socialLinks) social = JSON.parse(config.socialLinks);
    } catch {
      social = {};
    }

    form.reset({
      fromEmail: config.fromEmail ?? "",
      fromName: config.fromName ?? "",
      logoUrl: config.logoUrl ?? null,
      brandColor: config.brandColor ?? "#111111",
      companyAddress: config.companyAddress ?? null,
      footerTagline: config.footerTagline ?? null,
      twitter: social.twitter ?? null,
      facebook: social.facebook ?? null,
      instagram: social.instagram ?? null,
      youtube: social.youtube ?? null,
    });
  }, [config, isLoading, form, activeStoreId]);

  const saved = useDone();
  const onSubmit = async (values: EmailSenderConfigValues) => {
    const socialLinks: SocialLinks = {
      twitter: values.twitter || null,
      facebook: values.facebook || null,
      instagram: values.instagram || null,
      youtube: values.youtube || null,
    };

    // only include socialLinks if at least one is set
    const hasSocial = Object.values(socialLinks).some(Boolean);

    try {
      await upsert.mutateAsync({
        fromEmail: values.fromEmail,
        fromName: values.fromName,
        logoUrl: values.logoUrl ?? null,
        brandColor: values.brandColor ?? null,
        companyAddress: values.companyAddress ?? null,
        footerTagline: values.footerTagline ?? null,
        socialLinks: hasSocial ? JSON.stringify(socialLinks) : null,
      });
      saved.show();
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : "Failed to save settings",
      );
    }
  };

  if (!activeStoreId) {
    return (
      <EmptyState
        icon={<Mail />}
        title="Choose a store"
        description="Each store has its own email settings. Pick one in the store switcher."
      />
    );
  }

  if (isLoading || authStatus === "loading") return <Loading />;

  return (
    <div>
      <PageHeader title="Email" />

      <Form {...form}>
        <form
          onSubmit={form.handleSubmit(onSubmit)}
          className="mt-6 grid gap-x-12 gap-y-9 pb-6 lg:grid-cols-[minmax(0,1fr)_340px]"
        >
          <div className="min-w-0 space-y-9">
            <SettingsGroup
              stacked
              title="Who it's from"
              description="What people see in their inbox when you send a campaign."
            >
              <FormField
                control={form.control}
                name="fromName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel required>Sender name</FormLabel>
                    <FormControl>
                      <Input placeholder="Your store's name" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="fromEmail"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel required>Sender email</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="hello@salescenta.com"
                        type="email"
                        {...field}
                      />
                    </FormControl>
                    <SettingsHint>
                      Use an address on salescenta.com, or on your own domain
                      once SalesCenta has verified it for sending.
                    </SettingsHint>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </SettingsGroup>

            <SettingsGroup
              stacked
              title="Look"
              description="The logo is also on order and booking emails to customers."
            >
              <FormField
                control={form.control}
                name="logoUrl"
                render={({ field }) => (
                  <FormItem className="col-span-full">
                    <FormLabel>Logo</FormLabel>
                    <FormControl>
                      <CampaignImageUpload
                        value={field.value}
                        onChange={field.onChange}
                        label="Upload your logo"
                        aspectRatio="hero"
                      />
                    </FormControl>
                    <SettingsHint>
                      Best as a PNG with a clear background, at least 200px
                      wide.
                    </SettingsHint>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="brandColor"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Brand colour</FormLabel>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={field.value ?? "#111111"}
                        onChange={(e) => field.onChange(e.target.value)}
                        className="size-10 shrink-0 cursor-pointer rounded-md border border-input bg-background p-1"
                        aria-label="Pick a brand colour"
                      />
                      <FormControl>
                        <Input
                          placeholder="#111111"
                          value={field.value ?? ""}
                          onChange={field.onChange}
                        />
                      </FormControl>
                    </div>
                    <SettingsHint>
                      Behind the logo at the top, and on the buttons.
                    </SettingsHint>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </SettingsGroup>

            <SettingsGroup
              stacked
              title="At the bottom"
              description="The last lines of every campaign."
            >
              <FormField
                control={form.control}
                name="companyAddress"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Business address</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="14 Admiralty Way, Lekki, Lagos"
                        value={field.value ?? ""}
                        onChange={field.onChange}
                      />
                    </FormControl>
                    <SettingsHint>
                      Many countries&apos; rules for marketing email ask for
                      one.
                    </SettingsHint>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="footerTagline"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Tagline (optional)</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="Quality you can trust"
                        value={field.value ?? ""}
                        onChange={field.onChange}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </SettingsGroup>

            <SettingsGroup
              stacked
              title="Social links"
              description="Optional. Each one you add puts its icon at the bottom of your campaigns."
            >
              <FormField
                control={form.control}
                name="twitter"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>X (Twitter)</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="https://x.com/yourhandle"
                        value={field.value ?? ""}
                        onChange={field.onChange}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="facebook"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Facebook</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="https://facebook.com/yourpage"
                        value={field.value ?? ""}
                        onChange={field.onChange}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="instagram"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Instagram</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="https://instagram.com/yourhandle"
                        value={field.value ?? ""}
                        onChange={field.onChange}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="youtube"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>YouTube</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="https://youtube.com/@yourchannel"
                        value={field.value ?? ""}
                        onChange={field.onChange}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </SettingsGroup>
          </div>

          <aside className="hidden lg:block">
            <div className="sticky top-18 space-y-3 border-t pt-7">
              <h2 className="text-base font-semibold">Preview</h2>
              <FooterPreview
                fromName={form.watch("fromName") || "Your Store"}
                logoUrl={form.watch("logoUrl")}
                brandColor={form.watch("brandColor") ?? "#111111"}
                address={form.watch("companyAddress")}
                tagline={form.watch("footerTagline")}
                twitter={form.watch("twitter")}
                facebook={form.watch("facebook")}
                instagram={form.watch("instagram")}
                youtube={form.watch("youtube")}
              />
              <SettingsHint>
                The top and bottom of a campaign. What you write goes between
                them.
              </SettingsHint>
            </div>
          </aside>

          <FormActionBar>
            <Button
              type="submit"
              isLoading={upsert.isPending}
              busyLabel="Saving"
              doneLabel="Saved"
              isDone={saved.isDone}
            >
              Save changes
            </Button>
          </FormActionBar>
        </form>
      </Form>
    </div>
  );
}

// ── Footer preview ────────────────────────────────────────────
function FooterPreview({
  fromName,
  logoUrl,
  brandColor,
  address,
  tagline,
  twitter,
  facebook,
  instagram,
  youtube,
}: {
  fromName: string;
  logoUrl?: string | null;
  brandColor: string;
  address?: string | null;
  tagline?: string | null;
  twitter?: string | null;
  facebook?: string | null;
  instagram?: string | null;
  youtube?: string | null;
}) {
  const hasSocial = twitter || facebook || instagram || youtube;

  return (
    <div
      // light-scope: the footer as recipients see it, on white.
      className="light-scope rounded-lg overflow-hidden border bg-white text-center"
      style={{ fontFamily: "'Helvetica Neue', Helvetica, Arial, sans-serif" }}
    >
      {/* Header preview */}
      <div
        className="py-4 px-4 flex items-center justify-center"
        style={{ backgroundColor: brandColor }}
      >
        {logoUrl ? (
          <AppImage width={160} height={32} src={logoUrl} alt={fromName} className="h-8 object-contain w-auto" />
        ) : (
          <span className="text-white font-bold text-sm">{fromName}</span>
        )}
      </div>

      {/* Footer preview */}
      <div
        className="px-4 py-6 space-y-3 text-center"
        style={{ backgroundColor: "#111111" }}
      >
        {hasSocial && (
          <div className="flex justify-center gap-2">
            {twitter && (
              <div className="w-7 h-7 rounded-full bg-gray-700 flex items-center justify-center">
                <FaTwitter size={12} color="#888888" />
              </div>
            )}
            {facebook && (
              <div className="w-7 h-7 rounded-full bg-gray-700 flex items-center justify-center">
                <FaFacebook size={12} color="#888888" />
              </div>
            )}
            {instagram && (
              <div className="w-7 h-7 rounded-full bg-gray-700 flex items-center justify-center">
                <FaInstagram size={12} color="#888888" />
              </div>
            )}
            {youtube && (
              <div className="w-7 h-7 rounded-full bg-gray-700 flex items-center justify-center">
                <FaYoutube size={12} color="#888888" />
              </div>
            )}
          </div>
        )}

        {tagline && <p style={{ fontSize: 11, color: "#aaaaaa" }}>{tagline}</p>}

        <p style={{ fontSize: 11, color: "#999999" }}>
          {fromName}
          {address ? ` | ${address}` : ""}
        </p>

        <p style={{ fontSize: 11, color: "#777777" }}>
          © {new Date().getFullYear()} | All rights reserved.
        </p>

        <p style={{ fontSize: 11, color: "#777777" }}>
          No longer want to receive these emails?{" "}
          <span className="underline" style={{ color: "#aaaaaa" }}>
            Unsubscribe
          </span>
        </p>
      </div>
    </div>
  );
}
