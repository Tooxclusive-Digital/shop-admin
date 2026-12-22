import React from "react";

interface PageHeaderProps {
  title: string;
  children?: React.ReactNode;
  icon?: React.ReactNode;
  /** Sits beside the title, such as a list's location dropdown. */
  titleAddon?: React.ReactNode;
}

/**
 * The title block at the top of an admin page: the title (and anything
 * beside it, like a location dropdown) on the left, the page's actions on
 * the right (below on phones). No description or info tip: titles stand
 * on their own (removed across the admin, 2026-11-10). An icon, where a page passes one, sits in a brand-tint
 * tile beside the whole block rather than inline with the title.
 */
const PageHeader = ({ title, children, icon, titleAddon }: PageHeaderProps) => {
  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
      <div className="flex min-w-0 items-center gap-3.5">
        {icon && (
          // Sizes the icon itself, so pages passing 20px, 24px or a
          // size prop all come out the same.
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary [&_svg]:size-5">
            {icon}
          </div>
        )}
        <div className="min-w-0">
          {/* Titles show as written: CSS capitalize turned "Team and
              security" into "Team And Security" and a category called
              "iPhone cases" into "IPhone Cases". */}
          <div className="flex items-center gap-1">
            <h1 className="text-[22px] leading-8 font-semibold tracking-[-0.02em] text-foreground md:text-[25px]">
              {title}
            </h1>
            {titleAddon && <div className="ml-1.5">{titleAddon}</div>}
          </div>
        </div>
      </div>

      {/* empty:hidden, not a check on children: an action that renders
          nothing (a create button the user lacks permission for) still
          counts as a child, and would leave a gap on phones. */}
      <div className="flex max-w-full flex-wrap items-center gap-2 empty:hidden">
        {children}
      </div>
    </div>
  );
};

export default PageHeader;
