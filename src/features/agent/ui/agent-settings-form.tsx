"use client";

import { useEffect } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import z from "zod";
import { cn } from "@/lib/utils";
import { Button } from "@/shared/ui/button";
import { FormActionBar } from "@/shared/ui/form-action-bar";
import { SectionHeading } from "@/shared/ui/section-heading";
import { Input } from "@/shared/ui/input";
import { Textarea } from "@/shared/ui/textarea";
import { RadioGroup, RadioGroupItem } from "@/shared/ui/radio-group";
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
import { useSaveAgentSettings } from "../hooks/use-agent-settings";
import type { AgentPersona, AgentSettings } from "../types/agent";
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
    knowledge: z.string().max(8000),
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
    knowledge: settings?.knowledge ?? "",
  };
}

const PERSONAS: Array<{ value: AgentPersona; label: string }> = [
  { value: "woman", label: "A woman" },
  { value: "man", label: "A man" },
  { value: "assistant", label: "Assistant" },
];

/**
 * Who the agent is and what it knows. The first save sets it up; until
 * then there's no persona, and Try waits for it.
 */
export function AgentSettingsForm({
  storeId,
  settings,
}: {
  storeId: string;
  settings: AgentSettings | null;
}) {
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

  const submit = form.handleSubmit((v) =>
    save.mutateAsync({
      storeId,
      name: v.name.trim(),
      persona: v.persona,
      tone: v.tone,
      voice: v.voice.trim(),
      greeting: v.greetingMode === "own" ? v.greeting.trim() : null,
      ownerReference:
        v.owner === "name" ? v.ownerName.trim() : (v.owner as string),
      knowledge: v.knowledge.trim(),
    }),
  );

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

        <div className="space-y-4 rounded-lg border p-4">
          <SectionHeading>What {name} should know</SectionHeading>
          <FormField
            control={form.control}
            name="knowledge"
            render={({ field }) => (
              <FormItem>
                <FormControl>
                  <Textarea
                    rows={9}
                    placeholder={
                      "Returns: within 7 days, unused and in the box.\nDelivery: Lagos 1–2 days, other states 3–5 days.\nPayment: card, or transfer before dispatch.\nWe don't do pay on delivery outside Lagos."
                    }
                    {...field}
                  />
                </FormControl>
                <p className="text-xs text-muted-foreground">
                  Your rules, in your own words. {name} already knows your
                  products, prices, stock, delivery fees and pickup points.
                </p>
                <FormMessage />
              </FormItem>
            )}
          />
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
