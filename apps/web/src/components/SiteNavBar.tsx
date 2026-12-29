"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { Search } from "lucide-react";
import { SearchBar } from "@/components/SearchBar";
import { MobileTabBar, isTabActive } from "@/components/MobileTabBar";

/**
 * The interactive shell of SiteNav: fixed to the top with a
 * transparent gradient that gains a blur and a bottom border once
 * you scroll; the VeeWatch gold V mark + VEEREEL.TV wordmark on the
 * left (brand alignment, Dec 2026 — the mark is the VeeWatch logo
 * mark, the name stays Veereel), pill links in the centre (Discover
 * / My VeeWatch / Curators), search and the curator identity
 * (children, from the server) on the right. On phones the centre
 * links hide and the edge-anchored MobileTabBar below takes over.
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
          <Link href="/" className="flex shrink-0 items-center gap-2" aria-label="Veereel — home">
            <Image
              src="/v-mark.png"
              alt=""
              width={66}
              height={60}
              className="h-[30px] w-auto"
              priority
            />
            <span className="text-[22px] font-black tracking-tight text-[var(--gold)] sm:text-[26px]">VEEREEL.TV</span>
          </Link>

          <div className="hidden items-center gap-1 sm:flex">
            <NavLink href="/discover" active={isTabActive(pathname, "/discover")}>
              Discover
            </NavLink>
            <NavLink href="/titles" active={pathname === "/titles" || pathname.startsWith("/discover/titles")}>
              All titles
            </NavLink>
            <NavLink href="/my-veewatch" active={isTabActive(pathname, "/my-veewatch")}>
              My VeeWatch
            </NavLink>
            <NavLink href="/curators" active={isTabActive(pathname, "/curators")}>
              Curators
            </NavLink>
          </div>

          {/* Phones get a magnifier, not the full input: the wordmark
              plus a shrinking search field overflowed a 360–390px
              viewport (the input's own intrinsic min-width held it
              open), so portrait phones had to rotate to see the
              whole bar. The input lives on sm+ screens; on phones
              the magnifier opens the search page, and the bottom
              tab bar already has a Search tab. */}
          <div className="flex min-w-0 flex-1 items-center justify-end gap-3 sm:flex-none">
            <div className="hidden min-w-0 sm:block sm:w-44 sm:flex-none lg:w-56">
              <SearchBar compact className="w-full min-w-0" />
            </div>
            <Link
              href="/search"
              aria-label="Search"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[var(--border)] bg-white/10 text-[var(--text-muted)] transition-colors hover:text-[var(--accent)] sm:hidden"
            >
              <Search size={18} aria-hidden="true" />
            </Link>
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
