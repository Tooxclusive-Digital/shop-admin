"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import {
  PiFacebookLogo,
  PiGlobe,
  PiInstagramLogo,
  PiWhatsappLogo,
} from "react-icons/pi";
import type { IconType } from "react-icons";
import { zodResolver } from "@hookform/resolvers/zod";
import z from "zod";
import { cn } from "@/lib/utils";
import { Button } from "@/shared/ui/button";
import { useDone } from "@/shared/hooks/use-done";
import { FormActionBar } from "@/shared/ui/form-action-bar";
import { Input } from "@/shared/ui/input";
import { Textarea } from "@/shared/ui/textarea";
import { RadioGroup, RadioGroupItem } from "@/shared/ui/radio-group";
import {
  OptionField,
  SettingsGroup,
  SwitchRow,
  SwitchRows,
} from "@/shared/ui/settings-group";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/shared/ui/form";
import { useInstagramStatus } from "@/features/settings/integrations/instagram/hooks/use-instagram";
import { agentPaths } from "../agent-paths";
import { useSaveAgentSettings } from "../hooks/use-agent-settings";
import type { AgentPersona, AgentSelling, AgentSettings } from "../types/agent";
import { AgentFace } from "./agent-faces";

const OWNER_PRESETS = ["the team", "my boss", "the owner"] as const;

const schema = z
  .object({
    name: z.string().trim().min(1, "Give your assistant a name").max(40),
    // No default: the merchant always chooses.
    persona: z.enum(["woman", "man", "assistant"], {
      message: "Choose one",
    }),
    tone: z.enum(["warm", "formal"]),
    voice: z.string().max(1000),
    greetingMode: z.enum(["agent", "own"]),
    greeting: z.string().max(500),
    owner: z.enum([...OWNER_PRESETS, "name"]),
    ownerName: z.string().max(40),
    // Where it sells. Instagram waits for the store to connect an account.
    web: z.boolean(),
    instagram: z.boolean(),
    checkoutLinks: z.boolean(),
    payInChat: z.boolean(),
    helpMeChoose: z.boolean(),
    askContact: z.boolean(),
    negotiate: z.boolean(),
    negotiateFloorPercent: z
      .number({ message: "Enter a percentage" })
      .int()
      .min(1, "At least 1%")
      .max(50, "At most 50%"),
  })
  .superRefine((v, ctx) => {
    if (v.greetingMode === "own" && !v.greeting.trim()) {
      ctx.addIssue({
        code: "custom",
        path: ["greeting"],
        message: "Write the greeting, or let your assistant write it",
      });
    }
    if (v.owner === "name" && !v.ownerName.trim()) {
      ctx.addIssue({
        code: "custom",
        path: ["ownerName"],
        message: "Add a name",
      });
    }
  });

type Values = z.infer<typeof schema>;

function valuesFrom(settings: AgentSettings | null): Values {
  const ref = settings?.ownerReference ?? "the team";
  const preset = (OWNER_PRESETS as readonly string[]).includes(ref);
  return {
    name: settings?.name ?? "Temi",
    persona: settings?.persona as AgentPersona,
    tone: settings?.tone ?? "warm",
    voice: settings?.voice ?? "",
    greetingMode: settings?.greeting ? "own" : "agent",
    greeting: settings?.greeting ?? "",
    owner: preset ? (ref as (typeof OWNER_PRESETS)[number]) : "name",
    ownerName: preset ? "" : ref,
    // Off until the owner chooses (Tyler, 2026-11-17): setting the agent
    // up never puts it on the website by itself.
    web: settings ? settings.channels.includes("web") : false,
    instagram: settings ? settings.channels.includes("instagram") : false,
    ...(settings?.selling ?? SELLING_DEFAULTS),
  };
}

// The backend's defaults, for before the first save.
const SELLING_DEFAULTS: AgentSelling = {
  checkoutLinks: true,
  payInChat: true,
  helpMeChoose: true,
  askContact: true,
  negotiate: false,
  negotiateFloorPercent: 5,
};

const LATER_INSTAGRAM = {
  label: "Instagram",
  description: "Direct messages to your shop's account",
  Icon: PiInstagramLogo,
};

// The channels still to come, in the same inbox.
const LATER_CHANNELS = [
  {
    label: "Facebook",
    description: "Messenger, on your shop's Facebook Page",
    Icon: PiFacebookLogo,
  },
  {
    label: "WhatsApp",
    description: "Your business number",
    Icon: PiWhatsappLogo,
  },
] as const;

const OWNER_OPTIONS = [
  { value: "the team", label: "The team" },
  { value: "my boss", label: "My boss" },
  { value: "the owner", label: "The owner" },
  { value: "name", label: "By name" },
];

function ChannelName({
  Icon,
  children,
}: {
  Icon: IconType;
  children: React.ReactNode;
}) {
  return (
    <span className="flex items-center gap-2">
      <Icon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
      {children}
    </span>
  );
}

const PERSONAS: Array<{ value: AgentPersona; label: string }> = [
  { value: "woman", label: "A woman" },
  { value: "man", label: "A man" },
  { value: "assistant", label: "Assistant" },
];

/**
 * Who the agent is: its Settings page. The first save sets it up; until
 * then there's no persona, and Try waits for it. What it should know is
 * on Train.
 */
export function AgentSettingsForm({
  storeId,
  settings,
}: {
  storeId: string;
  settings: AgentSettings | null;
}) {
  const router = useRouter();
  const saved = useDone();
  const { data: instagram } = useInstagramStatus(storeId);
  const account = instagram?.account ?? null;
  // A company that can't connect it yet sees it under Later.
  const later =
    instagram?.available || account
      ? LATER_CHANNELS
      : [LATER_INSTAGRAM, ...LATER_CHANNELS];
  const save = useSaveAgentSettings();
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: valuesFrom(settings),
  });

  // Saved, or another store's agent: show what the backend holds.
  useEffect(() => {
    form.reset(valuesFrom(settings));
  }, [settings, form]);

  const name =
    useWatch({ control: form.control, name: "name" })?.trim() || "Temi";
  const greetingMode = useWatch({
    control: form.control,
    name: "greetingMode",
  });
  const owner = useWatch({ control: form.control, name: "owner" });
  const negotiate = useWatch({ control: form.control, name: "negotiate" });

  // One switch row: what it does, when it starts, and the switch.
  const switchRow = (
    key:
      | "checkoutLinks"
      | "payInChat"
      | "helpMeChoose"
      | "askContact"
      | "negotiate",
    label: string,
    description: string,
    starts?: string,
  ) => (
    <FormField
      control={form.control}
      name={key}
      render={({ field }) => (
        <SwitchRow
          label={label}
          description={
            <>
              {description}
              {starts && <span className="block">{starts}</span>}
            </>
          }
          checked={!!field.value}
          onCheckedChange={field.onChange}
        />
      )}
    />
  );

  const submit = form.handleSubmit(async (v) => {
    const settingUp = !settings;
    await save.mutateAsync({
      storeId,
      name: v.name.trim(),
      persona: v.persona,
      tone: v.tone,
      voice: v.voice.trim(),
      greeting: v.greetingMode === "own" ? v.greeting.trim() : null,
      ownerReference:
        v.owner === "name" ? v.ownerName.trim() : (v.owner as string),
      channels: [
        ...(v.web ? (["web"] as const) : []),
        ...(v.instagram ? (["instagram"] as const) : []),
        ...(settings?.channels ?? []).filter(
          (c) => c !== "web" && c !== "instagram",
        ),
      ],
      selling: {
        checkoutLinks: v.checkoutLinks,
        payInChat: v.payInChat,
        helpMeChoose: v.helpMeChoose,
        askContact: v.askContact,
        negotiate: v.negotiate,
        negotiateFloorPercent: v.negotiateFloorPercent,
      },
    });
    // Set up: straight to Train, to try it and tell it what to know.
    if (settingUp) saved.leave(() => router.push(agentPaths.train));
    else saved.show();
  });

  return (
    <Form {...form}>
      <form onSubmit={submit} className="space-y-9 pb-6">
        <SettingsGroup
          stacked
          title={`Who ${name} is`}
          className="border-t-0 pt-0"
        >
          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel required>Name</FormLabel>
                <FormControl>
                  <Input placeholder="Temi" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="persona"
            render={({ field }) => (
              <FormItem className="col-span-full">
                <FormLabel required>{name} is</FormLabel>
                <FormControl>
                  <RadioGroup
                    value={field.value ?? ""}
                    onValueChange={field.onChange}
                    className="grid grid-cols-1 gap-2 sm:grid-cols-3"
                  >
                    {PERSONAS.map((p) => (
                      <label
                        key={p.value}
                        className={cn(
                          "flex cursor-pointer items-center gap-3 rounded-lg border px-3 py-2.5 transition-colors",
                          field.value === p.value
                            ? "border-primary"
                            : "hover:border-foreground/30",
                        )}
                      >
                        <RadioGroupItem value={p.value} />
                        <span className="flex-1 text-sm font-medium">
                          {p.label}
                        </span>
                        <AgentFace
                          persona={p.value}
                          variant="line"
                          size={36}
                          className="text-foreground"
                        />
                      </label>
                    ))}
                  </RadioGroup>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="tone"
            render={({ field }) => (
              <FormItem className="col-span-full">
                <FormLabel>Tone</FormLabel>
                <FormControl>
                  <RadioGroup
                    value={field.value}
                    onValueChange={field.onChange}
                    className="flex gap-6"
                  >
                    <label className="flex items-center gap-2 text-sm">
                      <RadioGroupItem value="warm" /> Warm
                    </label>
                    <label className="flex items-center gap-2 text-sm">
                      <RadioGroupItem value="formal" /> Formal
                    </label>
                  </RadioGroup>
                </FormControl>
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="voice"
            render={({ field }) => (
              <FormItem className="col-span-full">
                <FormLabel>How {name} talks</FormLabel>
                <FormControl>
                  <Textarea
                    rows={2}
                    placeholder="Short and cheerful. Calls customers by name. Never pushy."
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="greetingMode"
            render={({ field }) => (
              <FormItem className="col-span-full">
                <FormLabel>Greeting</FormLabel>
                <FormControl>
                  <RadioGroup
                    value={field.value}
                    onValueChange={field.onChange}
                    className="flex flex-wrap gap-x-6 gap-y-2"
                  >
                    <label className="flex items-center gap-2 text-sm">
                      <RadioGroupItem value="agent" /> {name} writes it
                    </label>
                    <label className="flex items-center gap-2 text-sm">
                      <RadioGroupItem value="own" /> My own words
                    </label>
                  </RadioGroup>
                </FormControl>
              </FormItem>
            )}
          />
          {greetingMode === "own" && (
            <FormField
              control={form.control}
              name="greeting"
              render={({ field }) => (
                <FormItem className="col-span-full">
                  <FormControl>
                    <Textarea
                      rows={2}
                      placeholder="Welcome to our shop! What can I help you find today?"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          )}

          <FormField
            control={form.control}
            name="owner"
            render={({ field }) => (
              <OptionField
                label={`How ${name} refers to you`}
                required={false}
                field={field}
                options={OWNER_OPTIONS}
              />
            )}
          />
          {owner === "name" && (
            <FormField
              control={form.control}
              name="ownerName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Name</FormLabel>
                  <FormControl>
                    <Input placeholder="Ada" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          )}
        </SettingsGroup>

        <SettingsGroup stacked title={`Where ${name} sells`}>
          <SwitchRows>
            <FormField
              control={form.control}
              name="web"
              render={({ field }) => (
                <SwitchRow
                  label={<ChannelName Icon={PiGlobe}>Website</ChannelName>}
                  description={`A chat on your website, with ${name} answering customers. Try ${name} first, then switch this on when you're happy with the answers.`}
                  checked={!!field.value}
                  onCheckedChange={field.onChange}
                />
              )}
            />
            {(instagram?.available || account) && (
              <FormField
                control={form.control}
                name="instagram"
                render={({ field }) => (
                  <SwitchRow
                    label={
                      <ChannelName Icon={PiInstagramLogo}>
                        Instagram
                      </ChannelName>
                    }
                    description={
                      account ? (
                        `${name} answers messages to ${account.username ? `@${account.username}` : "your account"}. Photos, voice notes and questions about a story go to your team. Turn off automatic replies in the Instagram app first: they count as you answering, so ${name} stops.`
                      ) : (
                        <>
                          Direct messages to your shop&apos;s account.{" "}
                          <Link
                            href="/settings/integrations"
                            className="font-medium text-primary hover:underline"
                          >
                            Connect it in Integrations
                          </Link>{" "}
                          first.
                        </>
                      )
                    }
                    checked={!!account && !!field.value}
                    onCheckedChange={field.onChange}
                    disabled={!account}
                  />
                )}
              />
            )}
            {later.map(({ label, description, Icon }) => (
              <SwitchRow
                key={label}
                label={<ChannelName Icon={Icon}>{label}</ChannelName>}
                description={description}
                control={
                  <span className="text-[13px] text-muted-foreground">
                    Later
                  </span>
                }
              />
            ))}
          </SwitchRows>
        </SettingsGroup>

        <SettingsGroup stacked title={`How ${name} sells`}>
          <SwitchRows>
            {switchRow(
              "checkoutLinks",
              "Checkout links",
              `${name} fills the cart and sends a link to pay on your website. Off, ${name} sends the product's link instead.`,
            )}
            {switchRow(
              "payInChat",
              "Pay in the chat",
              "A card payment link in the chat. The order is made when they pay.",
              "Coming soon.",
            )}
            {switchRow(
              "helpMeChoose",
              "“Help me choose” button",
              `On your website's product pages, to ask ${name} about that product.`,
            )}
            {switchRow(
              "askContact",
              "Ask guests for contact details",
              "When a website chat is passed to you, a guest is asked for a phone number or email, so you can follow up.",
            )}
            {switchRow(
              "negotiate",
              "Customers can negotiate",
              `${name} may come down once per chat, never below your floor, with a one-time code that shows on the order.`,
              "Starts with follow-ups.",
            )}
            {negotiate && (
              <FormField
                control={form.control}
                name="negotiateFloorPercent"
                render={({ field }) => (
                  <FormItem className="sm:max-w-[200px]">
                    <FormLabel>Most off the price (%)</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        min={1}
                        max={50}
                        inputMode="numeric"
                        name={field.name}
                        ref={field.ref}
                        onBlur={field.onBlur}
                        value={Number.isNaN(field.value) ? "" : field.value}
                        onChange={(e) => field.onChange(e.target.valueAsNumber)}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}
          </SwitchRows>
        </SettingsGroup>

        <FormActionBar>
          <Button
            type="submit"
            disabled={
              form.formState.isSubmitting ||
              (!!settings && !form.formState.isDirty)
            }
            isLoading={form.formState.isSubmitting}
            busyLabel={settings ? "Saving" : "Setting up"}
            doneLabel={settings ? "Saved" : "Set up"}
            isDone={saved.isDone}
          >
            {settings ? "Save changes" : `Set up ${name}`}
          </Button>
          {settings && form.formState.isDirty && (
            <Button
              type="button"
              variant="ghost"
              onClick={() => form.reset(valuesFrom(settings))}
            >
              Discard
            </Button>
          )}
        </FormActionBar>
      </form>
    </Form>
  );
}
