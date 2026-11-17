"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import {
  PiFacebookLogo,
  PiGlobe,
  PiInstagramLogo,
  PiWhatsappLogo,
} from "react-icons/pi";
import { zodResolver } from "@hookform/resolvers/zod";
import z from "zod";
import { cn } from "@/lib/utils";
import { Button } from "@/shared/ui/button";
import { FormActionBar } from "@/shared/ui/form-action-bar";
import { SectionHeading } from "@/shared/ui/section-heading";
import { Input } from "@/shared/ui/input";
import { Textarea } from "@/shared/ui/textarea";
import { RadioGroup, RadioGroupItem } from "@/shared/ui/radio-group";
import { Switch } from "@/shared/ui/switch";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/shared/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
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
    // Where it sells: only the website can be chosen until the others
    // are connected.
    web: z.boolean(),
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

// The channels that join after the website chat, in the same inbox.
const LATER_CHANNELS = [
  {
    label: "Instagram",
    description: "Direct messages to your shop's account",
    Icon: PiInstagramLogo,
  },
  {
    label: "Facebook",
    description: "Messenger, with the same Meta login",
    Icon: PiFacebookLogo,
  },
  {
    label: "WhatsApp",
    description: "Your business number",
    Icon: PiWhatsappLogo,
  },
] as const;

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
        <FormItem className="flex items-start justify-between gap-4 py-3.5">
          <div className="space-y-0.5">
            <FormLabel className="mb-0">{label}</FormLabel>
            <p className="text-xs text-muted-foreground">
              {description}
              {starts && <span className="block">{starts}</span>}
            </p>
          </div>
          <FormControl>
            <Switch checked={!!field.value} onCheckedChange={field.onChange} />
          </FormControl>
        </FormItem>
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
        ...(settings?.channels ?? []).filter((c) => c !== "web"),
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
    if (settingUp) router.push(agentPaths.train);
  });

  return (
    <Form {...form}>
      <form onSubmit={submit} className="space-y-6">
        <div className="space-y-5 rounded-lg border p-4">
          <SectionHeading>Who {name} is</SectionHeading>

          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem className="sm:max-w-xs">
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
              <FormItem>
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
              <FormItem>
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
              <FormItem>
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
              <FormItem>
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
                <FormItem>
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

          <div className="grid grid-cols-1 items-start gap-4 sm:grid-cols-2">
            <FormField
              control={form.control}
              name="owner"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>How {name} refers to you</FormLabel>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="the team">The team</SelectItem>
                      <SelectItem value="my boss">My boss</SelectItem>
                      <SelectItem value="the owner">The owner</SelectItem>
                      <SelectItem value="name">By name</SelectItem>
                    </SelectContent>
                  </Select>
                </FormItem>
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
          </div>
        </div>

        <div className="rounded-lg border p-4">
          <SectionHeading>Where {name} sells</SectionHeading>
          <div className="divide-y">
            <FormField
              control={form.control}
              name="web"
              render={({ field }) => (
                <FormItem className="flex items-start gap-3 py-3.5">
                  <PiGlobe className="mt-0.5 size-5 shrink-0 text-muted-foreground" />
                  <div className="flex-1 space-y-0.5">
                    <FormLabel className="mb-0">Website</FormLabel>
                    <p className="text-xs text-muted-foreground">
                      A chat on your website, with {name} answering customers.
                      Try {name} first; switch this on when you&apos;re happy
                      with the answers.
                    </p>
                  </div>
                  <FormControl>
                    <Switch
                      checked={!!field.value}
                      onCheckedChange={field.onChange}
                    />
                  </FormControl>
                </FormItem>
              )}
            />
            {LATER_CHANNELS.map(({ label, description, Icon }) => (
              <div key={label} className="flex items-start gap-3 py-3.5">
                <Icon className="mt-0.5 size-5 shrink-0 text-muted-foreground" />
                <div className="flex-1 space-y-0.5">
                  <p className="text-sm leading-none font-medium">{label}</p>
                  <p className="text-xs text-muted-foreground">{description}</p>
                </div>
                <span className="text-xs text-muted-foreground">Later</span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-lg border p-4">
          <SectionHeading>How {name} sells</SectionHeading>
          <div className="divide-y">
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
              "When a chat is passed to you, a guest is asked for a phone number or email, so you can follow up.",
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
                  <FormItem className="py-3.5 sm:max-w-[200px]">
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
          </div>
        </div>

        <FormActionBar>
          <Button
            type="submit"
            disabled={
              form.formState.isSubmitting ||
              (!!settings && !form.formState.isDirty)
            }
          >
            {settings ? "Save" : `Set up ${name}`}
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
