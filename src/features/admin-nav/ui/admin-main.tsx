"use client";

import { usePathname } from "next/navigation";
import { useNavRail } from "../hooks/use-nav-rail";
import { useForgetRailExpandedOnLeave } from "../hooks/rail-expanded";
import {
  SIDEBAR_WIDTH_PX,
  SIDEBAR_WIDTH_ICON_ONLY_PX,
} from "../config/nav-rail";

/**
 * The content area's own left margin has to track AdminSidebar's actual
 * width, which now varies (full nav vs. the icon-only rail of the AI
 * Assistant and Point of Sale): previously a static md:ml-[255px] in the
 * (admin) layout, which was
 * fine while the sidebar was always 255px, but would either overlap the
 * narrower rail or leave the freed-up space unused otherwise. Mobile
 * never shows the fixed sidebar at all (see AdminSidebar's own
 * md:flex/hidden), so the margin is zeroed below the md breakpoint via
 * a plain media query rather than Tailwind's md: prefix, since this
 * value comes from JS, not a class.
 */
export function AdminMain({ children }: { children: React.ReactNode }) {
  const rail = useNavRail();
  useForgetRailExpandedOnLeave(usePathname());
  const width = rail ? SIDEBAR_WIDTH_ICON_ONLY_PX : SIDEBAR_WIDTH_PX;

  return (
    <div
      className="admin-main pt-[44px] w-full transition-[margin,width] duration-150"
      style={
        {
          "--admin-main-ml": `${width}px`,
        } as React.CSSProperties
      }
    >
      {children}
    </div>
  );
}
