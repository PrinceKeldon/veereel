"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Compass, Heart, Search, Users } from "lucide-react";

/**
 * The mobile bottom tab bar — the new look's phone navigation. It
 * sits flush at the bottom edge of the screen (full-width, no side
 * or bottom gap), with the same four destinations as the desktop
 * nav. The active tab is solid accent; the rest are muted. The
 * bar's own background extends into the iPhone safe-area inset so
 * it touches the edge, while the bottom padding keeps the tab
 * labels clear of the home indicator. Rendered by SiteNav (and
 * the My VeeWatch layout) so every main surface has it on small
 * screens. Pages that show it keep extra bottom padding on mobile
 * (pb-28) so page content never slides underneath it.
 */

export interface NavTab {
  href: string;
  label: string;
  icon: typeof Compass;
}

export const NAV_TABS: NavTab[] = [
  { href: "/discover", label: "Discover", icon: Compass },
  { href: "/my-veewatch", label: "My VeeWatch", icon: Heart },
  { href: "/curators", label: "Curators", icon: Users },
  { href: "/search", label: "Search", icon: Search },
];

/**
 * Which tab is active for the visible URL. Rewrites mean the
 * address bar shows the pretty path (/curators, /search), and
 * usePathname reflects that — so match on the pretty paths, not the
 * /discover/* destinations underneath.
 */
export function isTabActive(pathname: string, href: string): boolean {
  if (href === "/discover") {
    if (pathname === "/" || pathname === "/discover") return true;
    return (
      pathname.startsWith("/discover/") &&
      !pathname.startsWith("/discover/curator") &&
      !pathname.startsWith("/discover/search")
    );
  }
  if (href === "/my-veewatch") return pathname.startsWith("/my-veewatch");
  if (href === "/curators") {
    return (
      pathname === "/curators" ||
      pathname.startsWith("/curator/") ||
      pathname.startsWith("/discover/curator")
    );
  }
  if (href === "/search") return pathname === "/search" || pathname.startsWith("/discover/search");
  return false;
}

export function MobileTabBar() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Sections"
      className="fixed inset-x-0 bottom-0 z-50 flex items-center justify-between border-t border-white/10 bg-[#12121a]/90 px-2 pb-[calc(0.375rem+env(safe-area-inset-bottom))] pt-1.5 shadow-2xl backdrop-blur-md sm:hidden"
    >
      {NAV_TABS.map((tab) => {
        const Icon = tab.icon;
        const active = isTabActive(pathname, tab.href);
        return (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={active ? "page" : undefined}
            className={`flex flex-1 flex-col items-center gap-0.5 rounded-full px-2 py-1.5 text-[13px] font-extrabold transition-colors ${
              active ? "bg-[var(--accent)] text-white" : "text-[var(--text-muted)] hover:text-[var(--text)]"
            }`}
          >
            <Icon size={20} aria-hidden="true" />
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
