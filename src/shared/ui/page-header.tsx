import React from "react";
import InfoTooltip from "./info-tool-tip";

interface PageHeaderProps {
  title: string;
  description?: string;
  children?: React.ReactNode;
  icon?: React.ReactNode;
  tooltip?: string;
  /** Sits beside the title, such as a list's location dropdown. */
  titleAddon?: React.ReactNode;
}

/**
 * The title block at the top of an admin page: title, optional info tip
 * and description on the left, the page's actions on the right (below
 * on phones). An icon, where a page passes one, sits in a brand-tint
 * tile beside the whole block rather than inline with the title.
 */
const PageHeader = ({
  title,
  description,
  children,
  icon,
  tooltip,
  titleAddon,
}: PageHeaderProps) => {
  return (
    <div className="mb-4 flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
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
            <h1 className="text-lg font-semibold tracking-tight text-foreground md:text-xl">
              {title}
            </h1>
            {tooltip && <InfoTooltip content={tooltip} />}
            {titleAddon && <div className="ml-1.5">{titleAddon}</div>}
          </div>

          {description && (
            <p className="mt-1 max-w-2xl text-base text-pretty text-muted-foreground">
              {description}
            </p>
          )}
        </div>
      </div>

      {/* empty:hidden, not a check on children: an action that renders
          nothing (a create button the user lacks permission for) still
          counts as a child, and would leave a gap on phones. */}
      <div className="flex shrink-0 flex-wrap items-center gap-2 empty:hidden">
        {children}
      </div>
    </div>
  );
};

export default PageHeader;
