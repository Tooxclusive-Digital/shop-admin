"use client";

import * as React from "react";
import { ChevronLeft } from "lucide-react";
import { sectionLabel, type StorefrontSectionId } from "../ui/customiser-nav";
import { useEditing } from "../context/editing-context";
import {
  groupName,
  HERO,
  isEditable,
  sectionTypeOf,
} from "../helpers/home-parts";
import { DraftState } from "../types/customiser.type";
import { AppearanceEditor } from "./appearance-editor";
import { HeaderEditor } from "./header-editor";
import { HomepageEditor } from "./homepage-editor";
import { HomepageSectionsEditor } from "./homepage-sections-editor";
import { FooterEditor } from "./footer-editor";
import { SeoEditor } from "./seo-editor";
import { CategoryPageEditor } from "./category-page-editor";
import { ShopPageEditor } from "./shop-page-editor";
import { OwnProductPageEditor } from "./own-product-page-editor";
import { ProductPageEditor } from "./product-page-editor";
import { hasOwnProductPage } from "./theme-parts";
import { ResolvedStorefrontConfig } from "../types/storefront-config.types";
import { AboutEditor } from "./about-editor";
import { ContactEditor } from "./contact-editor";
import { ServicesEditor } from "./services-editor";
import { AnnouncementsEditor } from "./announcements-editor";

export function EditorPanel({
  section,
  resolved,
  draft,
  setDraft,
}: {
  section: StorefrontSectionId;
  resolved: ResolvedStorefrontConfig;
  draft: DraftState;
  setDraft: React.Dispatch<React.SetStateAction<DraftState>>;
}) {
  const { homePart, setHomePart } = useEditing();
  const group = section === "homepage" ? homePart?.group : undefined;
  // A part of the home page opens in place of the list; one with nothing to
  // change stays in it.
  const inPart =
    group && (group === HERO || isEditable(sectionTypeOf(group)))
      ? group
      : null;
  const top = React.useRef<HTMLDivElement>(null);
  const place = `${section}/${inPart ?? ""}`;
  React.useEffect(() => {
    top.current?.scrollIntoView({ block: "nearest" });
  }, [place]);

  return (
    <div>
      <div ref={top} />
      {/* A new part starts afresh: open folds and typed text are its own. */}
      <div key={place} className="space-y-5 p-4 md:p-5">
        <div>
          {inPart ? (
            <button
              type="button"
              onClick={() => setHomePart(null)}
              className="-ml-1 flex items-center gap-0.5 pb-2 text-sm font-medium text-primary"
            >
              <ChevronLeft className="size-4" />
              Home
            </button>
          ) : null}
          <h2 className="text-lg font-semibold">
            {inPart ? groupName(inPart) : sectionLabel(section)}
          </h2>
        </div>
        {section === "appearance" && (
          <AppearanceEditor
            resolved={resolved}
            draft={draft}
            setDraft={setDraft}
          />
        )}
        {section === "header" && (
          <HeaderEditor resolved={resolved} draft={draft} setDraft={setDraft} />
        )}
        {section === "announcements" && (
          <AnnouncementsEditor draft={draft} setDraft={setDraft} />
        )}
        {section === "homepage" && inPart === HERO && (
          <HomepageEditor
            resolved={resolved}
            draft={draft}
            setDraft={setDraft}
          />
        )}
        {section === "homepage" && inPart !== HERO && (
          <HomepageSectionsEditor
            resolved={resolved}
            draft={draft}
            setDraft={setDraft}
          />
        )}
        {section === "categoryPage" && (
          <CategoryPageEditor
            resolved={resolved}
            draft={draft}
            setDraft={setDraft}
          />
        )}
        {section === "shopPage" && (
          <ShopPageEditor
            resolved={resolved}
            draft={draft}
            setDraft={setDraft}
          />
        )}
        {section === "productPage" &&
          (hasOwnProductPage(resolved.meta?.themeKey) ? (
            <OwnProductPageEditor
              resolved={resolved}
              draft={draft}
              setDraft={setDraft}
            />
          ) : (
            <ProductPageEditor
              resolved={resolved}
              draft={draft}
              setDraft={setDraft}
            />
          ))}
        {section === "footer" && (
          <FooterEditor resolved={resolved} draft={draft} setDraft={setDraft} />
        )}
        {section === "seo" && (
          <SeoEditor resolved={resolved} draft={draft} setDraft={setDraft} />
        )}
        {section === "about" && (
          <AboutEditor resolved={resolved} draft={draft} setDraft={setDraft} />
        )}

        {section === "contact" && (
          <ContactEditor
            resolved={resolved}
            draft={draft}
            setDraft={setDraft}
          />
        )}

        {section === "services" && (
          <ServicesEditor
            resolved={resolved}
            draft={draft}
            setDraft={setDraft}
          />
        )}
      </div>
    </div>
  );
}
