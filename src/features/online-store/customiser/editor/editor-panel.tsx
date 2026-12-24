"use client";

import * as React from "react";
import { StorefrontSectionId } from "../ui/customiser-sidebar";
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
  return (
    <div className="col-span-5 border-r bg-card overflow-auto">
      <div className="p-4 space-y-4">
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
        {section === "homepage" && (
          <HomepageEditor
            resolved={resolved}
            draft={draft}
            setDraft={setDraft}
          />
        )}
        {section === "homeSections" && (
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
