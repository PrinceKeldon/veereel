"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { SearchBar } from "@/components/SearchBar";
import { MobileTabBar, isTabActive } from "@/components/MobileTabBar";

/**
 * The interactive shell of SiteNav: fixed to the top with a
 * transparent gradient that gains a blur and a bottom border once
 * you scroll; the VEEREEL* wordmark on the left, pill links in the
 * centre (Discover / My Kilig / Curators), search and the curator
 * identity (children, from the server) on the right. On phones the
 * centre links hide and the edge-anchored MobileTabBar below takes over.
 *
 * Fixed positioning means the bar leaves the flow, so a spacer of
 * the same height keeps the page from jumping underneath it.
 */
export function SiteNavBar({ children, overlay = false }: { children: React.ReactNode; overlay?: boolean }) {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <>
      {!overlay && <div aria-hidden="true" className="h-[68px]" />}
      <header
        className={`fixed inset-x-0 top-0 z-50 transition-all duration-300 ${
          scrolled
            ? "border-b border-white/10 bg-[#0a0a0f]/90 backdrop-blur-md"
            : "border-b border-transparent bg-gradient-to-b from-[#0a0a0f]/85 to-transparent"
        }`}
      >
        <nav className="mx-auto flex h-[68px] max-w-6xl items-center justify-between gap-3 px-4 sm:px-6" aria-label="Main">
          <Link href="/" className="display shrink-0 text-[26px] text-[var(--text)]" aria-label="Veereel — home">
            Veereel<span className="text-[var(--accent)]">*</span>
          </Link>

          <div className="hidden items-center gap-1 sm:flex">
            <NavLink href="/kilig" active={isTabActive(pathname, "/kilig")}>
              Discover
            </NavLink>
            <NavLink href="/my-kilig" active={isTabActive(pathname, "/my-kilig")}>
              My Kilig
            </NavLink>
            <NavLink href="/curators" active={isTabActive(pathname, "/curators")}>
              Curators
            </NavLink>
          </div>

          <div className="flex min-w-0 flex-1 items-center justify-end gap-3 sm:flex-none">
            <SearchBar compact className="min-w-0 flex-1 sm:w-44 sm:flex-none lg:w-56" />
            <div className="hidden shrink-0 sm:block">{children}</div>
          </div>
        </nav>
      </header>
      <MobileTabBar />
    </>
  );
}

function NavLink({
  href,
  active,
  children,
}: {
  href: string;
  active: boolean;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`rounded-full px-4 py-2 text-base font-bold transition-colors ${
        active ? "bg-white/10 text-[var(--text)]" : "text-[var(--text-muted)] hover:bg-white/5 hover:text-[var(--text)]"
      }`}
    >
      {children}
    </Link>
  );
}
