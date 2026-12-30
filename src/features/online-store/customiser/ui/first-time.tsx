"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/shared/ui/button";
import { useAutosaveDraft } from "../context/autosave-context";
import {
  heroPayload,
  imageAlt,
  slidesOf,
  withSlides,
} from "../draft/hero-draft";
import { ColourPanel, LogoPanel } from "../editor/appearance-editor";
import { ImageField } from "../editor/image-field";
import { WhatsappField } from "../editor/whatsapp-field";
import { footerPatch } from "../helpers/footer-patch";
import { LabeledInput } from "../helpers/helpers";
import { isWhatsapp } from "../helpers/whatsapp";
import type { DraftState, HeroSlideDraft } from "../types/customiser.type";
import type { ResolvedStorefrontConfig } from "../types/storefront-config.types";
import { PublishConfirmDialog } from "./publish-confirm-dialog";
import { SaveState } from "./save-state";

type StepId = "logo" | "colour" | "photo" | "words" | "whatsapp";

/**
 * A shop's first visit: what makes it theirs, one thing at a time, with the
 * shop beside it. Everything here is the same draft the full customiser
 * edits.
 */
export function FirstTime({
  resolved,
  draft,
  setDraft,
  onStep,
  onOwnWay,
  children,
}: {
  resolved: ResolvedStorefrontConfig;
  draft: DraftState;
  setDraft: React.Dispatch<React.SetStateAction<DraftState>>;
  /** The part of the shop the open step changes. */
  onStep: (part: string | null) => void;
  onOwnWay: () => void;
  /** The shop itself. Clicking a part of it opens its step. */
  children: (onPick: (part: string) => void) => React.ReactNode;
}) {
  const router = useRouter();
  const { autosave } = useAutosaveDraft();
  const [open, setOpen] = React.useState<StepId | null>("logo");
  const [done, setDone] = React.useState<StepId[]>([]);
  const [publishing, setPublishing] = React.useState(false);

  const patchHero = (changes: Partial<HeroSlideDraft>, debounceMs: number) => {
    const change = (d: DraftState) =>
      withSlides(
        { ...d, heroEnabled: true },
        slidesOf(d).map((s, i) => (i ? s : { ...s, ...changes })),
      );
    setDraft(change);
    autosave(
      { pages: { home: { hero: heroPayload(change(draft)) } } },
      { debounceMs },
    );
  };

  const setWhatsapp = (phone: string) => {
    const changes = {
      footerWhatsappPhone: phone,
      footerWhatsappEnabled: isWhatsapp(phone),
    };
    setDraft((d) => ({ ...d, ...changes }));
    autosave(footerPatch(resolved.footer, { ...draft, ...changes }), {
      debounceMs: 800,
    });
  };

  const steps: {
    id: StepId;
    label: string;
    part: string | null;
    body: React.ReactNode;
  }[] = [
    {
      id: "logo",
      label: "Your logo",
      part: "header",
      body: (
        <LogoPanel
          resolved={resolved}
          draft={draft}
          setDraft={setDraft}
          untitled
        />
      ),
    },
    {
      id: "colour",
      label: "Your colour",
      part: null,
      body: (
        <ColourPanel
          resolved={resolved}
          draft={draft}
          setDraft={setDraft}
          untitled
        />
      ),
    },
    // Where the banner shows products, there is no photo to choose.
    ...(draft.heroBand?.show === "products"
      ? []
      : [
          {
            id: "photo" as const,
            label: "Main photo",
            part: "hero",
            body: (
              <ImageField
                label="The first thing people see in your shop"
                image={{ src: draft.heroImageSrc, alt: draft.heroImageAlt }}
                alt={imageAlt(0)}
                folder="homepage"
                tag="hero-image"
                description="The photo for your main banner."
                onChange={(image) =>
                  patchHero(
                    {
                      imageSrc: image?.src ?? "",
                      imageAlt: image?.alt ?? "",
                    },
                    0,
                  )
                }
              />
            ),
          },
        ]),
    {
      id: "words",
      label: "Headline",
      part: "hero",
      body: (
        <div className="space-y-3">
          <LabeledInput
            label="Headline"
            value={draft.heroHeading}
            placeholder="New in this week"
            onChange={(heading) => patchHero({ heading }, 800)}
          />
          <LabeledInput
            label="Line under it"
            value={draft.heroSubtext}
            onChange={(subtext) => patchHero({ subtext }, 800)}
          />
        </div>
      ),
    },
    {
      id: "whatsapp",
      label: "WhatsApp number",
      part: "footer",
      body: (
        <WhatsappField
          hint="Shoppers get a button to chat with you."
          value={draft.footerWhatsappPhone ?? ""}
          onChange={setWhatsapp}
        />
      ),
    },
  ];

  const show = (id: StepId | null) => {
    setOpen(id);
    onStep(steps.find((s) => s.id === id)?.part ?? null);
  };

  const next = (id: StepId) => {
    const now = [...new Set([...done, id])];
    setDone(now);
    show(steps.find((s) => !now.includes(s.id))?.id ?? null);
  };

  const allDone = steps.every((s) => done.includes(s.id));
  const count = ["", "", "", "", "Four", "Five"][steps.length];

  return (
    <div className="flex h-dvh w-full flex-col overflow-y-auto bg-muted md:flex-row md:overflow-hidden">
      <section className="flex shrink-0 flex-col gap-6 bg-card p-5 md:w-[420px] md:overflow-y-auto md:border-r md:p-8">
        <div>
          <Button
            variant="ghost"
            className="-ml-2 size-10 p-0"
            aria-label="Back to Website"
            onClick={() => router.push("/online-store")}
          >
            <ArrowLeft className="size-5" />
          </Button>
          <h1 className="pt-3 text-2xl font-semibold">Get your shop ready</h1>
          <p className="pt-1 text-sm text-muted-foreground">
            {count} things. You can change them all later.
          </p>
        </div>

        <ol className="border-t">
          {steps.map((step, i) => {
            const isOpen = open === step.id;
            const isDone = done.includes(step.id) && !isOpen;
            return (
              <li key={step.id} className="border-b">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => show(isOpen ? null : step.id)}
                  className="flex w-full items-center gap-3 py-3.5 text-left font-medium"
                >
                  <span
                    className={cn(
                      "grid size-6 shrink-0 place-items-center rounded-full border text-xs font-semibold",
                      isDone
                        ? "border-primary bg-primary text-primary-foreground"
                        : isOpen
                          ? "border-primary text-primary"
                          : "text-muted-foreground",
                    )}
                  >
                    {isDone ? <Check className="size-3.5" /> : i + 1}
                  </span>
                  {step.label}
                </button>
                {isOpen ? (
                  <div className="space-y-4 pb-5 md:pl-9">
                    {step.body}
                    <Button onClick={() => next(step.id)}>
                      {done.length >= steps.length - 1 ? "Done" : "Next"}
                    </Button>
                  </div>
                ) : null}
              </li>
            );
          })}
        </ol>

        <div className="mt-auto space-y-2">
          <SaveNote />
          {allDone ? (
            <PublishConfirmDialog
              storeId={resolved.store.id}
              open={publishing}
              onOpenChange={setPublishing}
              onPublished={onOwnWay}
              firstTime
            >
              <Button className="h-11 w-full text-base">Open my shop</Button>
            </PublishConfirmDialog>
          ) : null}
          <Button
            variant="ghost"
            className="-ml-2 px-2 text-primary"
            onClick={onOwnWay}
          >
            I&apos;ll do it my own way
          </Button>
        </div>
      </section>
      <main className="h-[80dvh] shrink-0 md:h-auto md:min-w-0 md:flex-1">
        {children((part) => {
          const step = steps.find((s) => s.part === part);
          if (step) setOpen(step.id);
        })}
      </main>
    </div>
  );
}

/** Says when something couldn't be saved, and nothing otherwise. */
function SaveNote() {
  const { error } = useAutosaveDraft();
  return error ? <SaveState /> : null;
}
